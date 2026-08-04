import { FieldValue } from 'firebase-admin/firestore'
import { HttpsError } from 'firebase-functions/v2/https'
import { buildAccessContext } from '../auth/accessContext.js'
import type { CallableAuthContext } from '../auth/authTypes.js'
import { adminDb } from '../users/userRepository.js'
import {
  ALERT_RULE_VERSION,
  type AlertDocument,
  type VitalAlertInput,
} from './alertTypes.js'
import { evaluateVitalSigns } from './evaluateVitalSigns.js'

function requireActiveStaff(auth: CallableAuthContext | null | undefined) {
  const context = buildAccessContext(auth)
  if (!context.active)
    throw new HttpsError(
      'permission-denied',
      'An active staff account is required.',
    )
  return context
}

function parseObject(value: unknown) {
  if (value === null || typeof value !== 'object' || Array.isArray(value))
    throw new HttpsError('invalid-argument', 'Invalid alert request.')
  return value as Record<string, unknown>
}

function timestamp(value: unknown) {
  return typeof (value as { toMillis?: unknown })?.toMillis === 'function'
    ? (value as { toMillis: () => number }).toMillis()
    : 0
}

async function writeAudit(
  action: string,
  actorUid: string,
  actorRole: string,
  alert: Record<string, unknown>,
  previousStatus?: string,
) {
  await adminDb()
    .collection('auditLogs')
    .add({
      action,
      actorUid,
      actorRole,
      targetType: 'alert',
      targetId: alert.id,
      patientId: alert.patientId,
      patientNumber: alert.patientNumber,
      readingId: alert.vitalSignReadingId,
      ruleCode: alert.ruleCode,
      severity: alert.severity,
      ...(previousStatus ? { previousStatus } : {}),
      newStatus: alert.status,
      changedFields: [],
      success: true,
      createdAt: FieldValue.serverTimestamp(),
      schemaVersion: 1,
    })
}

export async function generateAlertsForVitalReading(
  reading: VitalAlertInput,
  actorUid: string,
  actorRole: string,
) {
  const candidates = evaluateVitalSigns(reading)
  for (const candidate of candidates) {
    const id = `${reading.id}_${candidate.ruleCode}`
    const reference = adminDb().collection('alerts').doc(id)
    if ((await reference.get()).exists) continue
    const alert = {
      id,
      patientId: reading.patientId,
      patientNumber: reading.patientNumber,
      vitalSignReadingId: reading.id,
      ruleVersion: ALERT_RULE_VERSION,
      ...candidate,
      status: 'new' as const,
      createdAt: FieldValue.serverTimestamp(),
      acknowledgedAt: null,
      acknowledgedBy: null,
      acknowledgedByRole: null,
      resolvedAt: null,
      resolvedBy: null,
      resolvedByRole: null,
      resolutionNote: null,
      isSynthetic: true as const,
      schemaVersion: 1 as const,
    }
    try {
      await reference.create(alert)
    } catch (error) {
      if ((error as { code?: unknown }).code === 6) continue
      throw error
    }
    await writeAudit('alert_created', actorUid, actorRole, alert)
  }
  return candidates.length
}

export async function listAlerts(
  auth: CallableAuthContext | null | undefined,
  data: unknown,
) {
  requireActiveStaff(auth)
  const input = parseObject(data)
  const allowed = new Set([
    'patientId',
    'status',
    'severity',
    'ruleCode',
    'from',
    'to',
    'page',
    'pageSize',
  ])
  if (Object.keys(input).some((key) => !allowed.has(key)))
    throw new HttpsError(
      'invalid-argument',
      'The request contains unsupported fields.',
    )
  const page = input.page === undefined ? 1 : input.page
  const pageSize = input.pageSize === undefined ? 20 : input.pageSize
  if (
    typeof page !== 'number' ||
    !Number.isInteger(page) ||
    page < 1 ||
    typeof pageSize !== 'number' ||
    !Number.isInteger(pageSize) ||
    pageSize < 1 ||
    pageSize > 50
  )
    throw new HttpsError('invalid-argument', 'Pagination is invalid.')
  const alerts = (
    await adminDb().collection('alerts').where('isSynthetic', '==', true).get()
  ).docs
    .map((document) => document.data() as AlertDocument)
    .filter((alert) => !input.patientId || alert.patientId === input.patientId)
    .filter(
      (alert) =>
        !input.status ||
        input.status === 'all' ||
        alert.status === input.status,
    )
    .filter(
      (alert) =>
        !input.severity ||
        input.severity === 'all' ||
        alert.severity === input.severity,
    )
    .filter((alert) => !input.ruleCode || alert.ruleCode === input.ruleCode)
    .filter(
      (alert) =>
        !input.from ||
        timestamp(alert.createdAt) >= new Date(input.from as string).getTime(),
    )
    .filter(
      (alert) =>
        !input.to ||
        timestamp(alert.createdAt) <= new Date(input.to as string).getTime(),
    )
    .sort(
      (left, right) => timestamp(right.createdAt) - timestamp(left.createdAt),
    )
  const start = (page - 1) * pageSize
  return {
    alerts: alerts.slice(start, start + pageSize),
    page,
    pageSize,
    total: alerts.length,
    hasNextPage: start + pageSize < alerts.length,
  }
}

export async function getPatientAlerts(
  auth: CallableAuthContext | null | undefined,
  data: unknown,
) {
  const input = parseObject(data)
  if (typeof input.patientId !== 'string' || !input.patientId.trim()) {
    throw new HttpsError('invalid-argument', 'Patient ID is required.')
  }
  return listAlerts(auth, input)
}

export async function acknowledgeAlert(
  auth: CallableAuthContext | null | undefined,
  data: unknown,
) {
  const active = requireActiveStaff(auth)
  const input = parseObject(data)
  if (
    Object.keys(input).some((key) => key !== 'id') ||
    typeof input.id !== 'string'
  )
    throw new HttpsError('invalid-argument', 'Alert ID is required.')
  const reference = adminDb().collection('alerts').doc(input.id)
  const snapshot = await reference.get()
  if (!snapshot.exists) throw new HttpsError('not-found', 'Alert not found.')
  const alert = snapshot.data() as AlertDocument
  if (alert.status === 'acknowledged' || alert.status === 'resolved')
    return { id: alert.id, status: alert.status }
  await reference.update({
    status: 'acknowledged',
    acknowledgedAt: FieldValue.serverTimestamp(),
    acknowledgedBy: active.uid,
    acknowledgedByRole: active.role,
  })
  await writeAudit(
    'alert_acknowledged',
    active.uid,
    active.role,
    { ...alert, status: 'acknowledged' },
    'new',
  )
  return { id: alert.id, status: 'acknowledged' }
}

export async function resolveAlert(
  auth: CallableAuthContext | null | undefined,
  data: unknown,
) {
  const active = requireActiveStaff(auth)
  if (active.role !== 'admin' && active.role !== 'doctor')
    throw new HttpsError('permission-denied', 'You cannot resolve alerts.')
  const input = parseObject(data)
  if (
    Object.keys(input).some((key) => !['id', 'resolutionNote'].includes(key)) ||
    typeof input.id !== 'string' ||
    (input.resolutionNote !== undefined &&
      (typeof input.resolutionNote !== 'string' ||
        input.resolutionNote.trim().length > 240))
  )
    throw new HttpsError(
      'invalid-argument',
      'Alert resolution input is invalid.',
    )
  const reference = adminDb().collection('alerts').doc(input.id)
  const snapshot = await reference.get()
  if (!snapshot.exists) throw new HttpsError('not-found', 'Alert not found.')
  const alert = snapshot.data() as AlertDocument
  if (alert.status === 'resolved') return { id: alert.id, status: 'resolved' }
  await reference.update({
    status: 'resolved',
    resolvedAt: FieldValue.serverTimestamp(),
    resolvedBy: active.uid,
    resolvedByRole: active.role,
    resolutionNote:
      typeof input.resolutionNote === 'string'
        ? input.resolutionNote.trim() || null
        : null,
  })
  await writeAudit(
    'alert_resolved',
    active.uid,
    active.role,
    { ...alert, status: 'resolved' },
    alert.status,
  )
  return { id: alert.id, status: 'resolved' }
}
