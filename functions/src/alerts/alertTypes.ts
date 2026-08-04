import type { AuthRole } from '../auth/authTypes.js'

export const ALERT_RULE_VERSION = 'DEMO_ALERT_RULES_V1' as const
export type AlertSeverity = 'low' | 'medium' | 'high' | 'critical'
export type AlertStatus = 'new' | 'acknowledged' | 'resolved'
export type AlertRuleCode =
  | 'LOW_OXYGEN'
  | 'HIGH_TEMPERATURE'
  | 'HIGH_HEART_RATE'
  | 'LOW_HEART_RATE'
  | 'HIGH_BLOOD_PRESSURE'
  | 'LOW_BLOOD_PRESSURE'

export type VitalAlertInput = {
  id: string
  patientId: string
  patientNumber: string
  heartRateBpm: number
  temperatureC: number
  oxygenSaturationPct: number
  systolicBloodPressureMmHg: number
  diastolicBloodPressureMmHg: number
  isSynthetic: boolean
  readingStatus: 'valid' | 'voided'
}

export type AlertCandidate = {
  ruleCode: AlertRuleCode
  severity: AlertSeverity
  title: string
  safeMessage: string
  triggeringMeasurement: string
  thresholdOperator: '<' | '>' | '>='
  thresholdValue: number
  observedValue: number
  unit: string
}

export type AlertDocument = AlertCandidate & {
  id: string
  patientId: string
  patientNumber: string
  vitalSignReadingId: string
  ruleVersion: typeof ALERT_RULE_VERSION
  status: AlertStatus
  createdAt: unknown
  acknowledgedAt: unknown
  acknowledgedBy: string | null
  acknowledgedByRole: AuthRole | null
  resolvedAt: unknown
  resolvedBy: string | null
  resolvedByRole: AuthRole | null
  resolutionNote: string | null
  isSynthetic: true
  schemaVersion: 1
}
