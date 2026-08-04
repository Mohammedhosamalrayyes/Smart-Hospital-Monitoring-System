import { httpsCallable } from 'firebase/functions'
import { functions } from '../config/firebase'

export type AlertStatus = 'new' | 'acknowledged' | 'resolved'
export type AlertSeverity = 'low' | 'medium' | 'high' | 'critical'
export type AlertRecord = {
  id: string
  patientId: string
  patientNumber: string
  vitalSignReadingId: string
  ruleCode: string
  ruleVersion: string
  severity: AlertSeverity
  title: string
  safeMessage: string
  observedValue: number
  unit: string
  status: AlertStatus
  createdAt: unknown
  resolutionNote: string | null
}
export type AlertFilters = {
  patientId?: string
  status?: AlertStatus | 'all'
  severity?: AlertSeverity | 'all'
  ruleCode?: string
  from?: string
  to?: string
  page: number
  pageSize: number
}
export type AlertListResult = {
  alerts: AlertRecord[]
  page: number
  pageSize: number
  total: number
  hasNextPage: boolean
}
export async function listAlerts(filters: AlertFilters) {
  return (
    await httpsCallable<AlertFilters, AlertListResult>(
      functions,
      'listAlertsCallable',
    )(filters)
  ).data
}
export async function acknowledgeAlert(id: string) {
  return (
    await httpsCallable<{ id: string }, { id: string; status: AlertStatus }>(
      functions,
      'acknowledgeAlertCallable',
    )({ id })
  ).data
}
export async function resolveAlert(id: string, resolutionNote: string) {
  return (
    await httpsCallable<
      { id: string; resolutionNote: string },
      { id: string; status: AlertStatus }
    >(
      functions,
      'resolveAlertCallable',
    )({ id, resolutionNote })
  ).data
}
