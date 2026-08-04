import { httpsCallable } from 'firebase/functions'
import { functions } from '../config/firebase'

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
  recordedByRole: 'admin' | 'doctor' | 'nurse'
  source: 'manual'
  readingStatus: VitalStatus
  voidReason: string | null
}

export type VitalSummary = Omit<VitalReading, 'source' | 'voidReason'> & {
  latestReadingId: string
}

export type VitalListFilters = {
  patientId: string
  status: VitalStatus | 'all'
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

export async function recordVitalSigns(input: VitalInput) {
  return (
    await httpsCallable<
      VitalInput,
      Pick<VitalReading, 'id' | 'patientId' | 'patientNumber'>
    >(
      functions,
      'recordVitalSignsCallable',
    )(input)
  ).data
}

export async function getLatestVitalSigns(patientId: string) {
  return (
    await httpsCallable<{ patientId: string }, VitalSummary | null>(
      functions,
      'getLatestVitalSignsCallable',
    )({ patientId })
  ).data
}

export async function listPatientVitalSigns(filters: VitalListFilters) {
  return (
    await httpsCallable<VitalListFilters, VitalListResult>(
      functions,
      'listPatientVitalSignsCallable',
    )(filters)
  ).data
}

export async function voidVitalSignReading(id: string, reason: string) {
  return (
    await httpsCallable<
      { id: string; reason: string },
      { id: string; readingStatus: 'voided' }
    >(
      functions,
      'voidVitalSignReadingCallable',
    )({ id, reason })
  ).data
}
