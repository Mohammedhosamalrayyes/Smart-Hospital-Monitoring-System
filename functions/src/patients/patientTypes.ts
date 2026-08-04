import type { AuthRole } from '../auth/authTypes.js'

export const patientStatuses = [
  'admitted',
  'stable',
  'critical',
  'discharged',
  'archived',
] as const

export type PatientStatus = (typeof patientStatuses)[number]

export type PatientRecord = {
  id: string
  syntheticPatientCode: string
  displayName: string
  normalizedSearch: string
  ageBand: 'adult' | 'pediatric' | 'senior'
  ward: string
  bedNumber: string
  status: PatientStatus
  assignedDoctorUid: string | null
  assignedNurseUid: string | null
  diagnosisSummary: string
  isSynthetic: true
  createdAt: unknown
  updatedAt: unknown
  createdBy: string
  updatedBy: string
  archivedAt: unknown
  schemaVersion: 1
}

export type PatientListInput = {
  search?: string
  status?: PatientStatus | 'all'
  ward?: string
  page?: number
  pageSize?: number
}

export type PatientListResult = {
  patients: PatientRecord[]
  page: number
  pageSize: number
  total: number
  hasNextPage: boolean
}

export type PatientInput = {
  syntheticPatientCode: string
  displayName: string
  ageBand: PatientRecord['ageBand']
  ward: string
  bedNumber: string
  status: Exclude<PatientStatus, 'archived'>
  assignedDoctorUid: string | null
  assignedNurseUid: string | null
  diagnosisSummary: string
}

export type UpdatePatientInput = PatientInput & { id: string }

export type PatientAuditAction =
  | 'patient_created'
  | 'patient_updated'
  | 'patient_archived'
  | 'patient_restored'

export type PatientAuditInput = {
  action: PatientAuditAction
  actorUid: string
  actorRole: AuthRole
  patientId: string
  changedFields: string[]
}
