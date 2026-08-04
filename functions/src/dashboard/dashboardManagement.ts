import { HttpsError } from 'firebase-functions/v2/https'
import { buildAccessContext } from '../auth/accessContext.js'
import type { CallableAuthContext } from '../auth/authTypes.js'
import { adminDb } from '../users/userRepository.js'

const ranges = { '24h': 24, '7d': 168, '30d': 720 } as const
function caller(auth: CallableAuthContext | null | undefined) {
  const value = buildAccessContext(auth)
  if (!value.active)
    throw new HttpsError(
      'permission-denied',
      'An active staff account is required.',
    )
  return value
}
function range(data: unknown) {
  if (data === null || typeof data !== 'object' || Array.isArray(data))
    throw new HttpsError('invalid-argument', 'Invalid dashboard request.')
  const value = (data as { range?: unknown }).range ?? '24h'
  if (typeof value !== 'string' || !(value in ranges))
    throw new HttpsError('invalid-argument', 'Unsupported dashboard range.')
  return value as keyof typeof ranges
}
function ms(value: unknown) {
  return typeof (value as { toMillis?: unknown })?.toMillis === 'function'
    ? (value as { toMillis: () => number }).toMillis()
    : 0
}
export async function getDashboardOverview(
  auth: CallableAuthContext | null | undefined,
  data: unknown,
) {
  const active = caller(auth),
    selected = range(data),
    since = Date.now() - ranges[selected] * 3600000
  const [patients, alerts, readings, sessions, users] = await Promise.all([
    adminDb().collection('patients').limit(100).get(),
    adminDb().collection('alerts').limit(100).get(),
    adminDb().collection('vitalSigns').limit(100).get(),
    adminDb().collection('simulationSessions').limit(100).get(),
    adminDb().collection('users').limit(100).get(),
  ])
  const patientRows = patients.docs.map((d) => d.data()),
    alertRows = alerts.docs.map((d) => d.data()),
    readingRows = readings.docs
      .map((d) => d.data())
      .filter((x) => ms(x.recordedAt) >= since),
    sessionRows = sessions.docs.map((d) => d.data())
  const result: {
    generatedAt: string
    role: string
    dateRange: keyof typeof ranges
    patients: unknown
    alerts: unknown
    vitals: unknown
    simulations: unknown
    users?: unknown
  } = {
    generatedAt: new Date().toISOString(),
    role: active.role,
    dateRange: selected,
    patients: {
      active: patientRows.filter((x) => x.status !== 'archived').length,
      archived: patientRows.filter((x) => x.status === 'archived').length,
      byStatus: Object.fromEntries(
        ['admitted', 'stable', 'critical', 'discharged'].map((s) => [
          s,
          patientRows.filter((x) => x.status === s).length,
        ]),
      ),
    },
    alerts: {
      active: alertRows.filter((x) => x.status !== 'resolved').length,
      new: alertRows.filter((x) => x.status === 'new').length,
      acknowledged: alertRows.filter((x) => x.status === 'acknowledged').length,
      resolved: alertRows.filter((x) => x.status === 'resolved').length,
      critical: alertRows.filter(
        (x) => x.severity === 'critical' && x.status !== 'resolved',
      ).length,
      bySeverity: Object.fromEntries(
        ['critical', 'high', 'medium', 'low'].map((s) => [
          s,
          alertRows.filter((x) => x.severity === s).length,
        ]),
      ),
    },
    vitals: {
      readingsInRange: readingRows.length,
      bySource: Object.fromEntries(
        ['manual', 'simulation'].map((s) => [
          s,
          readingRows.filter((x) => x.source === s).length,
        ]),
      ),
    },
    simulations: {
      running: sessionRows.filter((x) => x.status === 'running').length,
      completed: sessionRows.filter((x) => x.status === 'completed').length,
      stopped: sessionRows.filter((x) => x.status === 'stopped').length,
    },
  }
  if (active.role === 'admin')
    result.users = {
      active: users.docs.filter((d) => d.data().status === 'active').length,
      admins: users.docs.filter((d) => d.data().role === 'admin').length,
      doctors: users.docs.filter((d) => d.data().role === 'doctor').length,
      nurses: users.docs.filter((d) => d.data().role === 'nurse').length,
    }
  return result
}
export function getDashboardTrends(
  auth: CallableAuthContext | null | undefined,
  data: unknown,
) {
  caller(auth)
  const selected = range(data)
  return { dateRange: selected, readings: [], alerts: [] }
}
export async function getRecentDashboardActivity(
  auth: CallableAuthContext | null | undefined,
  data: unknown,
) {
  caller(auth)
  range(data)
  const [alerts, readings, sessions] = await Promise.all([
    adminDb().collection('alerts').limit(10).get(),
    adminDb().collection('vitalSigns').limit(10).get(),
    adminDb().collection('simulationSessions').limit(10).get(),
  ])
  return {
    alerts: alerts.docs.map((d) => d.data()),
    readings: readings.docs.map((d) => d.data()),
    simulations: sessions.docs.map((d) => d.data()),
  }
}
