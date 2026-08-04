import { HttpsError } from 'firebase-functions/v2/https'
import {
  reportRanges,
  reportTypes,
  type ReportFilters,
  type ReportRange,
  type ReportRequest,
  type ReportType,
} from './reportTypes.js'

const allowedFilters: Record<ReportType, string[]> = {
  patient_monitoring_summary: ['patientId', 'range'],
  vital_signs_history: ['patientId', 'range', 'source', 'readingStatus'],
  alerts_report: ['patientId', 'range', 'severity', 'status'],
  operational_monitoring_summary: ['range'],
}

function object(value: unknown, message: string) {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) {
    throw new HttpsError('invalid-argument', message)
  }
  return value as Record<string, unknown>
}

function enumValue<T extends readonly string[]>(
  value: unknown,
  allowed: T,
  message: string,
): T[number] {
  if (typeof value !== 'string' || !allowed.includes(value)) {
    throw new HttpsError('invalid-argument', message)
  }
  return value
}

function optionalEnum<T extends readonly string[]>(
  value: unknown,
  allowed: T,
  defaultValue: T[number],
  message: string,
) {
  return value === undefined ? defaultValue : enumValue(value, allowed, message)
}

function patientId(value: unknown, required: boolean) {
  if (value === undefined && !required) return undefined
  if (
    typeof value !== 'string' ||
    value.length < 1 ||
    value.length > 128 ||
    !/^[A-Za-z0-9_-]+$/.test(value)
  ) {
    throw new HttpsError(
      'invalid-argument',
      'A valid synthetic patient identifier is required.',
    )
  }
  return value
}

export function parseCatalogRequest(data: unknown) {
  const input = object(data, 'Invalid report catalog request.')
  if (Object.keys(input).length > 0) {
    throw new HttpsError(
      'invalid-argument',
      'The report catalog request contains unsupported fields.',
    )
  }
}

export function parseReportRequest(data: unknown): ReportRequest {
  const input = object(data, 'Invalid report request.')
  if (
    Object.keys(input).some(
      (key) => key !== 'reportType' && key !== 'filters',
    ) ||
    !('reportType' in input) ||
    !('filters' in input)
  ) {
    throw new HttpsError(
      'invalid-argument',
      'The report request contains unsupported or missing fields.',
    )
  }

  const reportType = enumValue(
    input.reportType,
    reportTypes,
    'Unsupported report type.',
  )
  const filters = object(input.filters, 'Invalid report filters.')
  if (
    Object.keys(filters).some(
      (key) => !allowedFilters[reportType].includes(key),
    )
  ) {
    throw new HttpsError(
      'invalid-argument',
      'The report filters contain unsupported fields.',
    )
  }

  const parsed: ReportFilters = {
    range: enumValue(
      filters.range,
      reportRanges,
      'Unsupported report date range.',
    ),
  }
  if (
    reportType === 'patient_monitoring_summary' ||
    reportType === 'vital_signs_history'
  ) {
    parsed.patientId = patientId(filters.patientId, true)
  } else if (reportType === 'alerts_report') {
    parsed.patientId = patientId(filters.patientId, false)
  }
  if (reportType === 'vital_signs_history') {
    parsed.source = optionalEnum(
      filters.source,
      ['all', 'manual', 'simulation'] as const,
      'all',
      'Unsupported vital-sign source.',
    )
    parsed.readingStatus = optionalEnum(
      filters.readingStatus,
      ['all', 'valid', 'voided'] as const,
      'all',
      'Unsupported reading status.',
    )
  }
  if (reportType === 'alerts_report') {
    parsed.severity = optionalEnum(
      filters.severity,
      ['all', 'low', 'medium', 'high', 'critical'] as const,
      'all',
      'Unsupported alert severity.',
    )
    parsed.status = optionalEnum(
      filters.status,
      ['all', 'new', 'acknowledged', 'resolved'] as const,
      'all',
      'Unsupported alert status.',
    )
  }
  return { reportType, filters: parsed }
}

export function resolveReportWindow(range: ReportRange, now: Date) {
  const hours: Record<ReportRange, number> = {
    last_24_hours: 24,
    last_7_days: 24 * 7,
    last_30_days: 24 * 30,
  }
  const to = now.getTime()
  const from = to - hours[range] * 60 * 60 * 1000
  return { from, to }
}

export function rangeLabel(range: ReportRange) {
  return {
    last_24_hours: 'Last 24 hours',
    last_7_days: 'Last 7 days',
    last_30_days: 'Last 30 days',
  }[range]
}
