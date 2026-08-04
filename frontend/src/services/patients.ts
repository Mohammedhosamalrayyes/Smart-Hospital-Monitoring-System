import { httpsCallable } from 'firebase/functions'
import { functions } from '../config/firebase'

export type PatientStatus =
  'admitted' | 'stable' | 'critical' | 'discharged' | 'archived'

export type PatientRecord = {
  id: string
  syntheticPatientCode: string
  displayName: string
  ageBand: 'adult' | 'pediatric' | 'senior'
  ward: string
  bedNumber: string
  status: PatientStatus
  assignedDoctorUid: string | null
  assignedNurseUid: string | null
  diagnosisSummary: string
  createdAt: unknown
  updatedAt: unknown
  createdBy: string
  updatedBy: string
  archivedAt: unknown
  schemaVersion: 1
}

export type PatientInput = Omit<
  PatientRecord,
  | 'id'
  | 'createdAt'
  | 'updatedAt'
  | 'createdBy'
  | 'updatedBy'
  | 'archivedAt'
  | 'schemaVersion'
>

export type PatientListFilters = {
  search: string
  status: PatientStatus | 'all'
  ward: string
  page: number
  pageSize: number
}

export type PatientListResult = {
  patients: PatientRecord[]
  page: number
  pageSize: number
  total: number
  hasNextPage: boolean
}

export async function listManagedPatients(filters: PatientListFilters) {
  return (
    await httpsCallable<PatientListFilters, PatientListResult>(
      functions,
      'listManagedPatientsCallable',
    )(filters)
  ).data
}

export async function getManagedPatient(id: string) {
  return (
    await httpsCallable<{ id: string }, PatientRecord>(
      functions,
      'getManagedPatientCallable',
    )({ id })
  ).data
}

export async function createManagedPatient(input: PatientInput) {
  return (
    await httpsCallable<PatientInput, PatientRecord>(
      functions,
      'createManagedPatientCallable',
    )(input)
  ).data
}

export async function updateManagedPatient(
  input: PatientInput & { id: string },
) {
  return (
    await httpsCallable<PatientInput & { id: string }, PatientRecord>(
      functions,
      'updateManagedPatientCallable',
    )(input)
  ).data
}

export async function archiveManagedPatient(id: string) {
  return (
    await httpsCallable<{ id: string }, PatientRecord>(
      functions,
      'archiveManagedPatientCallable',
    )({ id })
  ).data
}

export async function restoreManagedPatient(id: string) {
  return (
    await httpsCallable<{ id: string }, PatientRecord>(
      functions,
      'restoreManagedPatientCallable',
    )({ id })
  ).data
}
