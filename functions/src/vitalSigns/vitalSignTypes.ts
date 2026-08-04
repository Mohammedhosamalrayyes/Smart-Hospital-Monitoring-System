import type { AuthRole } from '../auth/authTypes.js'

export type VitalStatus = 'valid' | 'voided'
export type VitalInput = {
  patientId: string
  heartRateBpm: number
  temperatureC: number
  oxygenSaturationPct: number
  systolicBloodPressureMmHg: number
  diastolicBloodPressureMmHg: number
  note?: string
}
export type VitalReading = VitalInput & {
  id: string
  patientNumber: string
  recordedAt: unknown
  recordedBy: string
  recordedByRole: AuthRole
  source: 'manual'
  isSynthetic: true
  schemaVersion: 1
  readingStatus: VitalStatus
  voidedAt: unknown
  voidedBy: string | null
  voidReason: string | null
}
export type VitalListInput = {
  patientId: string
  status?: VitalStatus | 'all'
  page: number
  pageSize: number
  from?: string
  to?: string
}
export type VitalListResult = {
  readings: VitalReading[]
  page: number
  pageSize: number
  total: number
  hasNextPage: boolean
}
export type VitalSummary = Pick<
  VitalReading,
  | 'patientId'
  | 'patientNumber'
  | 'heartRateBpm'
  | 'temperatureC'
  | 'oxygenSaturationPct'
  | 'systolicBloodPressureMmHg'
  | 'diastolicBloodPressureMmHg'
  | 'recordedAt'
  | 'recordedBy'
  | 'recordedByRole'
> & {
  latestReadingId: string
  readingStatus: 'valid'
  isSynthetic: true
  updatedAt: unknown
  schemaVersion: 1
}
