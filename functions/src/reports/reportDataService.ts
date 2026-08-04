import { HttpsError } from 'firebase-functions/v2/https'
import type { AuthRole } from '../auth/authTypes.js'
import { adminDb } from '../users/userRepository.js'
import { reportTitle } from './reportCatalog.js'
import {
  reportDisclaimers,
  type BuiltReport,
  type ReportCell,
  type ReportPreview,
  type ReportRequest,
  type ReportSection,
} from './reportTypes.js'
import { rangeLabel, resolveReportWindow } from './reportValidation.js'

const limits = {
  patientReadings: 50,
  patientAlerts: 50,
  patientSimulations: 20,
  vitalHistory: 300,
  alerts: 300,
  operationalScan: 300,
} as const

type Row = Record<string, unknown>

function timestampMs(value: unknown) {
  if (typeof (value as { toMillis?: unknown })?.toMillis === 'function') {
    return (value as { toMillis: () => number }).toMillis()
  }
  if (typeof value === 'string' || typeof value === 'number') {
    const parsed = new Date(value).getTime()
    return Number.isFinite(parsed) ? parsed : 0
  }
  return 0
}

function timestampIso(value: unknown) {
  const milliseconds = timestampMs(value)
  return milliseconds > 0 ? new Date(milliseconds).toISOString() : null
}

function text(value: unknown, fallback = '') {
  return typeof value === 'string' ? value : fallback
}

function numberValue(value: unknown) {
  return typeof value === 'number' && Number.isFinite(value) ? value : 0
}

function inWindow(value: unknown, from: number, to: number) {
  const milliseconds = timestampMs(value)
  return milliseconds >= from && milliseconds <= to
}

function countBy(rows: Row[], field: string, values: string[]) {
  return Object.fromEntries(
    values.map((value) => [
      value,
      rows.filter((row) => row[field] === value).length,
    ]),
  )
}

function distributionSection(
  title: string,
  label: string,
  counts: Record<string, number>,
): ReportSection {
  return {
    title,
    columns: [
      { key: 'category', label },
      { key: 'count', label: 'Count' },
    ],
    rows: Object.entries(counts).map(([category, count]) => ({
      category,
      count,
    })),
    emptyMessage: 'No bounded synthetic metrics are available.',
  }
}

async function getSyntheticPatient(patientId: string) {
  const snapshot = await adminDb().collection('patients').doc(patientId).get()
  const data = snapshot.data()
  if (!snapshot.exists) {
    throw new HttpsError('not-found', 'Synthetic patient not found.')
  }
  if (data?.isSynthetic !== true) {
    throw new HttpsError(
      'failed-precondition',
      'Reports are available only for synthetic patients.',
    )
  }
  return {
    id: snapshot.id,
    patientNumber: text(data.syntheticPatientCode, 'SYN-UNKNOWN'),
    displayName: text(data.displayName, 'Synthetic Patient'),
    status: text(data.status, 'admitted'),
    ward: text(data.ward, 'Unassigned'),
    bedNumber: text(data.bedNumber, 'Unassigned'),
  }
}

async function patientRows(
  collectionName: string,
  patientId: string,
  orderField: string,
  limit: number,
) {
  const snapshot = await adminDb()
    .collection(collectionName)
    .where('patientId', '==', patientId)
    .orderBy(orderField, 'desc')
    .limit(limit + 1)
    .get()
  return {
    rows: snapshot.docs
      .map((document) => document.data())
      .filter((row) => row.isSynthetic === true),
    truncated: snapshot.size > limit,
  }
}

async function collectionRows(
  collectionName: string,
  orderField: string | null,
  limit: number,
) {
  let query = adminDb()
    .collection(collectionName)
    .limit(limit + 1)
  if (orderField) {
    query = adminDb()
      .collection(collectionName)
      .orderBy(orderField, 'desc')
      .limit(limit + 1)
  }
  const snapshot = await query.get()
  return {
    rows: snapshot.docs.map((document) => document.data()),
    truncated: snapshot.size > limit,
  }
}

function basePreview(
  request: ReportRequest,
  role: AuthRole,
  generatedAt: string,
  appliedFilters: Record<string, string>,
  summary: ReportPreview['summary'],
  sections: ReportSection[],
  resultCount: number,
  truncated: boolean,
  appliedLimits: Record<string, number>,
): ReportPreview {
  return {
    reportType: request.reportType,
    title: reportTitle(request.reportType),
    generatedAt,
    generatedByRole: role,
    appliedFilters,
    summary,
    sections,
    resultCount,
    truncation: { truncated, appliedLimits },
    disclaimers: [...reportDisclaimers],
  }
}

function vitalRow(row: Row): Record<string, ReportCell> {
  const voided = row.readingStatus === 'voided'
  return {
    recordedAt: timestampIso(row.recordedAt),
    heartRate: numberValue(row.heartRateBpm),
    temperature: numberValue(row.temperatureC),
    oxygen: numberValue(row.oxygenSaturationPct),
    bloodPressure: `${numberValue(row.systolicBloodPressureMmHg)}/${numberValue(row.diastolicBloodPressureMmHg)}`,
    source: text(row.source, 'manual'),
    status: text(row.readingStatus, 'valid'),
    recorderRole: text(row.recordedByRole, 'staff'),
    voidInfo: voided
      ? `${timestampIso(row.voidedAt) ?? 'Time unavailable'} - ${text(row.voidReason, 'No safe reason supplied')}`
      : 'Not voided',
  }
}

function alertRow(row: Row): Record<string, ReportCell> {
  return {
    createdAt: timestampIso(row.createdAt),
    patientNumber: text(row.patientNumber, 'SYN-UNKNOWN'),
    ruleCode: text(row.ruleCode),
    ruleVersion: text(row.ruleVersion),
    observed: `${numberValue(row.observedValue)} ${text(row.unit)}`.trim(),
    threshold:
      `${text(row.thresholdOperator)} ${numberValue(row.thresholdValue)} ${text(row.unit)}`.trim(),
    severity: text(row.severity),
    status: text(row.status),
    acknowledgedAt: timestampIso(row.acknowledgedAt),
    resolvedAt: timestampIso(row.resolvedAt),
    resolutionNote: text(row.resolutionNote, 'None'),
  }
}

async function patientMonitoringReport(
  role: AuthRole,
  request: ReportRequest,
  now: Date,
): Promise<BuiltReport> {
  const patientId = request.filters.patientId as string
  const patient = await getSyntheticPatient(patientId)
  const window = resolveReportWindow(request.filters.range, now)
  const [readingsResult, alertsResult, simulationsResult, latestSnapshot] =
    await Promise.all([
      patientRows(
        'vitalSigns',
        patientId,
        'recordedAt',
        limits.patientReadings,
      ),
      patientRows('alerts', patientId, 'createdAt', limits.patientAlerts),
      patientRows(
        'simulationSessions',
        patientId,
        'createdAt',
        limits.patientSimulations,
      ),
      adminDb().collection('patientVitalSummaries').doc(patientId).get(),
    ])
  const readings = readingsResult.rows
    .filter((row) => inWindow(row.recordedAt, window.from, window.to))
    .slice(0, limits.patientReadings)
  const alerts = alertsResult.rows
    .filter((row) => inWindow(row.createdAt, window.from, window.to))
    .slice(0, limits.patientAlerts)
  const simulations = simulationsResult.rows.slice(0, limits.patientSimulations)
  const latest = latestSnapshot.data()
  const severity = countBy(alerts, 'severity', [
    'critical',
    'high',
    'medium',
    'low',
  ])
  const lifecycle = countBy(alerts, 'status', [
    'new',
    'acknowledged',
    'resolved',
  ])
  const sections: ReportSection[] = [
    {
      title: 'Recent vital-sign readings',
      columns: [
        { key: 'recordedAt', label: 'Recorded' },
        { key: 'heartRate', label: 'HR (bpm)' },
        { key: 'temperature', label: 'Temp (C)' },
        { key: 'oxygen', label: 'O2 (%)' },
        { key: 'bloodPressure', label: 'BP (mmHg)' },
        { key: 'source', label: 'Source' },
        { key: 'status', label: 'Status' },
      ],
      rows: readings.map(vitalRow),
      emptyMessage: 'No synthetic readings exist in the selected range.',
    },
    {
      title: 'Recent alerts',
      columns: [
        { key: 'createdAt', label: 'Created' },
        { key: 'ruleCode', label: 'Rule' },
        { key: 'observed', label: 'Observed' },
        { key: 'severity', label: 'Severity' },
        { key: 'status', label: 'Status' },
      ],
      rows: alerts.map(alertRow),
      emptyMessage: 'No synthetic alerts exist in the selected range.',
    },
    {
      title: 'Recent simulation sessions',
      columns: [
        { key: 'createdAt', label: 'Created' },
        { key: 'mode', label: 'Scenario' },
        { key: 'status', label: 'Status' },
        { key: 'readings', label: 'Readings' },
        { key: 'alerts', label: 'Alerts' },
      ],
      rows: simulations.map((row) => ({
        createdAt: timestampIso(row.createdAt),
        mode: text(row.mode),
        status: text(row.status),
        readings: numberValue(row.generatedReadingCount),
        alerts: numberValue(row.generatedAlertCount),
      })),
      emptyMessage: 'No synthetic simulation sessions are available.',
    },
  ]
  const latestSummary =
    latest?.isSynthetic === true
      ? `${numberValue(latest.heartRateBpm)} bpm, ${numberValue(latest.temperatureC)} C, ${numberValue(latest.oxygenSaturationPct)}% O2, ${numberValue(latest.systolicBloodPressureMmHg)}/${numberValue(latest.diastolicBloodPressureMmHg)} mmHg at ${timestampIso(latest.recordedAt) ?? 'unknown time'}`
      : 'No valid synthetic reading available'
  const truncated =
    readingsResult.truncated ||
    alertsResult.truncated ||
    simulationsResult.truncated
  const preview = basePreview(
    request,
    role,
    now.toISOString(),
    {
      patient: patient.patientNumber,
      range: rangeLabel(request.filters.range),
    },
    [
      { label: 'Patient number', value: patient.patientNumber },
      { label: 'Synthetic display name', value: patient.displayName },
      {
        label: 'Record status',
        value: patient.status === 'archived' ? 'archived' : 'active',
      },
      { label: 'Admission status', value: patient.status },
      {
        label: 'Ward and bed',
        value: `${patient.ward} / ${patient.bedNumber}`,
      },
      { label: 'Latest valid reading', value: latestSummary },
      { label: 'Reading count in range', value: readings.length },
      ...Object.entries(severity).map(([key, value]) => ({
        label: `${key} alerts`,
        value,
      })),
      ...Object.entries(lifecycle).map(([key, value]) => ({
        label: `${key} alerts`,
        value,
      })),
    ],
    sections,
    readings.length + alerts.length + simulations.length,
    truncated,
    {
      recentReadings: limits.patientReadings,
      recentAlerts: limits.patientAlerts,
      recentSimulationSessions: limits.patientSimulations,
    },
  )
  return {
    preview,
    audit: { patientId, patientNumber: patient.patientNumber },
  }
}

async function vitalHistoryReport(
  role: AuthRole,
  request: ReportRequest,
  now: Date,
): Promise<BuiltReport> {
  const patientId = request.filters.patientId as string
  const patient = await getSyntheticPatient(patientId)
  const window = resolveReportWindow(request.filters.range, now)
  const result = await patientRows(
    'vitalSigns',
    patientId,
    'recordedAt',
    limits.vitalHistory,
  )
  const rows = result.rows
    .filter((row) => inWindow(row.recordedAt, window.from, window.to))
    .filter(
      (row) =>
        !request.filters.source ||
        request.filters.source === 'all' ||
        row.source === request.filters.source,
    )
    .filter(
      (row) =>
        !request.filters.readingStatus ||
        request.filters.readingStatus === 'all' ||
        row.readingStatus === request.filters.readingStatus,
    )
    .slice(0, limits.vitalHistory)
  const preview = basePreview(
    request,
    role,
    now.toISOString(),
    {
      patient: patient.patientNumber,
      range: rangeLabel(request.filters.range),
      source: request.filters.source ?? 'all',
      readingStatus: request.filters.readingStatus ?? 'all',
    },
    [
      { label: 'Patient number', value: patient.patientNumber },
      { label: 'Synthetic display name', value: patient.displayName },
      { label: 'Selected range', value: rangeLabel(request.filters.range) },
      { label: 'Rows returned', value: rows.length },
    ],
    [
      {
        title: 'Vital-sign history',
        columns: [
          { key: 'recordedAt', label: 'Recorded' },
          { key: 'heartRate', label: 'HR' },
          { key: 'temperature', label: 'Temp' },
          { key: 'oxygen', label: 'O2' },
          { key: 'bloodPressure', label: 'BP' },
          { key: 'source', label: 'Source' },
          { key: 'status', label: 'Status' },
          { key: 'recorderRole', label: 'Recorder role' },
          { key: 'voidInfo', label: 'Safe void information' },
        ],
        rows: rows.map(vitalRow),
        emptyMessage: 'No synthetic vital-sign readings match the filters.',
      },
    ],
    rows.length,
    result.truncated,
    { vitalSigns: limits.vitalHistory },
  )
  return {
    preview,
    audit: { patientId, patientNumber: patient.patientNumber },
  }
}

async function alertsReport(
  role: AuthRole,
  request: ReportRequest,
  now: Date,
): Promise<BuiltReport> {
  const patient = request.filters.patientId
    ? await getSyntheticPatient(request.filters.patientId)
    : null
  const window = resolveReportWindow(request.filters.range, now)
  const result = patient
    ? await patientRows('alerts', patient.id, 'createdAt', limits.alerts)
    : await collectionRows('alerts', 'createdAt', limits.alerts)
  const rows = result.rows
    .filter((row) => row.isSynthetic === true)
    .filter((row) => inWindow(row.createdAt, window.from, window.to))
    .filter(
      (row) =>
        !request.filters.severity ||
        request.filters.severity === 'all' ||
        row.severity === request.filters.severity,
    )
    .filter(
      (row) =>
        !request.filters.status ||
        request.filters.status === 'all' ||
        row.status === request.filters.status,
    )
    .slice(0, limits.alerts)
  const preview = basePreview(
    request,
    role,
    now.toISOString(),
    {
      range: rangeLabel(request.filters.range),
      patient: patient?.patientNumber ?? 'all synthetic patients',
      severity: request.filters.severity ?? 'all',
      status: request.filters.status ?? 'all',
    },
    [
      { label: 'Selected range', value: rangeLabel(request.filters.range) },
      { label: 'Rows returned', value: rows.length },
      ...Object.entries(
        countBy(rows, 'severity', ['critical', 'high', 'medium', 'low']),
      ).map(([key, value]) => ({ label: `${key} alerts`, value })),
      ...Object.entries(
        countBy(rows, 'status', ['new', 'acknowledged', 'resolved']),
      ).map(([key, value]) => ({ label: `${key} alerts`, value })),
    ],
    [
      {
        title: 'Synthetic demonstration alerts',
        columns: [
          { key: 'createdAt', label: 'Created' },
          { key: 'patientNumber', label: 'Patient' },
          { key: 'ruleCode', label: 'Rule code' },
          { key: 'ruleVersion', label: 'Version' },
          { key: 'observed', label: 'Observed' },
          { key: 'threshold', label: 'Demo threshold' },
          { key: 'severity', label: 'Severity' },
          { key: 'status', label: 'Status' },
          { key: 'acknowledgedAt', label: 'Acknowledged' },
          { key: 'resolvedAt', label: 'Resolved' },
          { key: 'resolutionNote', label: 'Safe resolution note' },
        ],
        rows: rows.map(alertRow),
        emptyMessage: 'No synthetic alerts match the selected filters.',
      },
    ],
    rows.length,
    result.truncated,
    { alerts: limits.alerts },
  )
  return {
    preview,
    audit: patient
      ? { patientId: patient.id, patientNumber: patient.patientNumber }
      : {},
  }
}

async function operationalReport(
  role: AuthRole,
  request: ReportRequest,
  now: Date,
): Promise<BuiltReport> {
  const window = resolveReportWindow(request.filters.range, now)
  const [patientsResult, alertsResult, readingsResult, simulationsResult] =
    await Promise.all([
      collectionRows('patients', null, limits.operationalScan),
      collectionRows('alerts', 'createdAt', limits.operationalScan),
      collectionRows('vitalSigns', 'recordedAt', limits.operationalScan),
      collectionRows('simulationSessions', 'createdAt', limits.operationalScan),
    ])
  const patients = patientsResult.rows.filter((row) => row.isSynthetic === true)
  const alerts = alertsResult.rows.filter((row) => row.isSynthetic === true)
  const readings = readingsResult.rows.filter(
    (row) =>
      row.isSynthetic === true &&
      inWindow(row.recordedAt, window.from, window.to),
  )
  const simulations = simulationsResult.rows.filter(
    (row) => row.isSynthetic === true,
  )
  const patientStatus = countBy(patients, 'status', [
    'admitted',
    'stable',
    'critical',
    'discharged',
    'archived',
  ])
  const alertSeverity = countBy(alerts, 'severity', [
    'critical',
    'high',
    'medium',
    'low',
  ])
  const alertStatus = countBy(alerts, 'status', [
    'new',
    'acknowledged',
    'resolved',
  ])
  const readingSource = countBy(readings, 'source', ['manual', 'simulation'])
  const simulationStatus = countBy(simulations, 'status', [
    'pending',
    'running',
    'stopped',
    'completed',
    'failed',
  ])
  const summary: ReportPreview['summary'] = [
    {
      label: 'Active patients',
      value: patients.filter((row) => row.status !== 'archived').length,
    },
    { label: 'Archived patients', value: patientStatus.archived ?? 0 },
    {
      label: 'Active alerts',
      value: alerts.filter((row) => row.status !== 'resolved').length,
    },
    {
      label: 'Critical active alerts',
      value: alerts.filter(
        (row) => row.severity === 'critical' && row.status !== 'resolved',
      ).length,
    },
    { label: 'Readings in range', value: readings.length },
    { label: 'Running simulations', value: simulationStatus.running ?? 0 },
    { label: 'Completed simulations', value: simulationStatus.completed ?? 0 },
    { label: 'Stopped simulations', value: simulationStatus.stopped ?? 0 },
  ]
  let usersTruncated = false
  if (role === 'admin') {
    const usersResult = await collectionRows(
      'users',
      null,
      limits.operationalScan,
    )
    usersTruncated = usersResult.truncated
    const users = usersResult.rows
    summary.push(
      { label: 'Total users', value: users.length },
      {
        label: 'Active users',
        value: users.filter((row) => row.status === 'active').length,
      },
      {
        label: 'Inactive users',
        value: users.filter((row) => row.status === 'inactive').length,
      },
      {
        label: 'Administrators',
        value: users.filter((row) => row.role === 'admin').length,
      },
      {
        label: 'Doctors',
        value: users.filter((row) => row.role === 'doctor').length,
      },
      {
        label: 'Nurses',
        value: users.filter((row) => row.role === 'nurse').length,
      },
    )
  }
  const truncated =
    patientsResult.truncated ||
    alertsResult.truncated ||
    readingsResult.truncated ||
    simulationsResult.truncated ||
    usersTruncated
  return {
    preview: basePreview(
      request,
      role,
      now.toISOString(),
      { range: rangeLabel(request.filters.range) },
      summary,
      [
        distributionSection(
          'Patient admission-status distribution',
          'Status',
          patientStatus,
        ),
        distributionSection('Alerts by severity', 'Severity', alertSeverity),
        distributionSection(
          'Alerts by lifecycle status',
          'Status',
          alertStatus,
        ),
        distributionSection('Readings by source', 'Source', readingSource),
        distributionSection(
          'Simulations by status',
          'Status',
          simulationStatus,
        ),
      ],
      patients.length + alerts.length + readings.length + simulations.length,
      truncated,
      { collectionScan: limits.operationalScan },
    ),
    audit: {},
  }
}

export async function buildReport(
  role: AuthRole,
  request: ReportRequest,
  now = new Date(),
): Promise<BuiltReport> {
  switch (request.reportType) {
    case 'patient_monitoring_summary':
      return patientMonitoringReport(role, request, now)
    case 'vital_signs_history':
      return vitalHistoryReport(role, request, now)
    case 'alerts_report':
      return alertsReport(role, request, now)
    case 'operational_monitoring_summary':
      return operationalReport(role, request, now)
  }
}

export const reportRowLimits = limits
