import { patientInvalidArgument } from './patientErrors.js'
import {
  patientStatuses,
  type PatientInput,
  type PatientListInput,
  type PatientStatus,
  type UpdatePatientInput,
} from './patientTypes.js'

const allowedFields = new Set([
  'syntheticPatientCode',
  'displayName',
  'ageBand',
  'ward',
  'bedNumber',
  'status',
  'assignedDoctorUid',
  'assignedNurseUid',
  'diagnosisSummary',
])

export function normalizePatientText(value: string) {
  return value.trim().replace(/\s+/g, ' ')
}

function record(value: unknown) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw patientInvalidArgument()
  }

  return value as Record<string, unknown>
}

function text(value: unknown, label: string, maxLength: number) {
  if (typeof value !== 'string') {
    throw patientInvalidArgument(`${label} is required.`)
  }

  const normalized = normalizePatientText(value)
  if (!normalized || normalized.length > maxLength) {
    throw patientInvalidArgument(`${label} is invalid.`)
  }

  return normalized
}

function optionalUid(value: unknown, label: string) {
  if (value === null || value === undefined || value === '') {
    return null
  }

  const uid = text(value, label, 128)
  if (uid.length < 8) {
    throw patientInvalidArgument(`${label} is invalid.`)
  }

  return uid
}

function assertKnownFields(
  input: Record<string, unknown>,
  extra: string[] = [],
) {
  for (const key of Object.keys(input)) {
    if (!allowedFields.has(key) && !extra.includes(key)) {
      throw patientInvalidArgument(`${key} is not allowed.`)
    }
  }
}

function parsePatientFields(value: unknown): PatientInput {
  const input = record(value)
  assertKnownFields(input)
  const syntheticPatientCode = text(
    input.syntheticPatientCode,
    'Synthetic patient code',
    32,
  ).toUpperCase()
  const displayName = text(input.displayName, 'Display name', 80)
  const ward = text(input.ward, 'Ward', 40)
  const bedNumber = text(input.bedNumber, 'Bed number', 20)
  const diagnosisSummary = text(
    input.diagnosisSummary,
    'Synthetic summary',
    240,
  )

  if (!/^SYN-[A-Z0-9-]{4,28}$/.test(syntheticPatientCode)) {
    throw patientInvalidArgument('Synthetic patient code must begin with SYN-.')
  }
  if (!displayName.startsWith('Synthetic ')) {
    throw patientInvalidArgument('Display name must begin with Synthetic.')
  }
  if (!diagnosisSummary.startsWith('Synthetic ')) {
    throw patientInvalidArgument('Synthetic summary must begin with Synthetic.')
  }
  if (
    input.ageBand !== 'adult' &&
    input.ageBand !== 'pediatric' &&
    input.ageBand !== 'senior'
  ) {
    throw patientInvalidArgument('Age band is invalid.')
  }
  if (
    !patientStatuses.includes(
      input.status as (typeof patientStatuses)[number],
    ) ||
    input.status === 'archived'
  ) {
    throw patientInvalidArgument('Status is invalid.')
  }

  return {
    syntheticPatientCode,
    displayName,
    ageBand: input.ageBand,
    ward,
    bedNumber,
    status: input.status as Exclude<PatientStatus, 'archived'>,
    assignedDoctorUid: optionalUid(input.assignedDoctorUid, 'Assigned doctor'),
    assignedNurseUid: optionalUid(input.assignedNurseUid, 'Assigned nurse'),
    diagnosisSummary,
  }
}

export function parseCreatePatientInput(value: unknown) {
  return parsePatientFields(value)
}

export function parseUpdatePatientInput(value: unknown): UpdatePatientInput {
  const input = record(value)
  assertKnownFields(input, ['id'])
  const id = text(input.id, 'Patient ID', 128)
  const fields = { ...input }
  delete fields.id

  return { id, ...parsePatientFields(fields) }
}

export function parsePatientId(value: unknown) {
  const input = record(value)
  assertKnownFields(input, ['id'])
  return text(input.id, 'Patient ID', 128)
}

export function parsePatientListInput(value: unknown): PatientListInput {
  const input = value === undefined ? {} : record(value)
  const page = input.page === undefined ? 1 : input.page
  const pageSize = input.pageSize === undefined ? 10 : input.pageSize
  const status = input.status ?? 'all'
  const ward =
    input.ward === undefined || input.ward === ''
      ? ''
      : text(input.ward, 'Ward', 40)

  if (!Number.isInteger(page) || typeof page !== 'number' || page < 1) {
    throw patientInvalidArgument('Page is invalid.')
  }
  if (
    !Number.isInteger(pageSize) ||
    typeof pageSize !== 'number' ||
    pageSize < 1 ||
    pageSize > 50
  ) {
    throw patientInvalidArgument('Page size is invalid.')
  }
  if (
    status !== 'all' &&
    !patientStatuses.includes(status as (typeof patientStatuses)[number])
  ) {
    throw patientInvalidArgument('Status is invalid.')
  }

  return {
    search:
      input.search === undefined || input.search === ''
        ? ''
        : text(input.search, 'Search', 80).toLowerCase(),
    status: status as PatientStatus | 'all',
    ward,
    page,
    pageSize,
  }
}
