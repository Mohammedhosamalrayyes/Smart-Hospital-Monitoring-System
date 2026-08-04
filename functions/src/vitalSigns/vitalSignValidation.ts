import { HttpsError } from 'firebase-functions/v2/https'
import type { VitalInput, VitalListInput } from './vitalSignTypes.js'

function fail(message: string): never {
  throw new HttpsError('invalid-argument', message)
}

function asObject(value: unknown) {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) {
    fail('Invalid vital-sign request.')
  }

  return value as Record<string, unknown>
}

function requiredNumber(
  value: unknown,
  label: string,
  minimum: number,
  maximum: number,
) {
  if (
    typeof value !== 'number' ||
    !Number.isFinite(value) ||
    value < minimum ||
    value > maximum
  ) {
    fail(`${label} is invalid.`)
  }

  return value
}

function optionalDate(value: unknown, label: string) {
  if (value === undefined) {
    return undefined
  }

  if (typeof value !== 'string' || Number.isNaN(new Date(value).getTime())) {
    fail(`${label} is invalid.`)
  }

  return value
}

export function parseVitalInput(value: unknown): VitalInput {
  const input = asObject(value)
  const allowedFields = new Set([
    'patientId',
    'heartRateBpm',
    'temperatureC',
    'oxygenSaturationPct',
    'systolicBloodPressureMmHg',
    'diastolicBloodPressureMmHg',
    'note',
  ])

  if (Object.keys(input).some((key) => !allowedFields.has(key))) {
    fail('The request contains unsupported fields.')
  }
  if (typeof input.patientId !== 'string' || !input.patientId.trim()) {
    fail('Patient ID is required.')
  }

  const systolicBloodPressureMmHg = requiredNumber(
    input.systolicBloodPressureMmHg,
    'Systolic pressure',
    40,
    260,
  )
  const diastolicBloodPressureMmHg = requiredNumber(
    input.diastolicBloodPressureMmHg,
    'Diastolic pressure',
    20,
    180,
  )
  if (systolicBloodPressureMmHg <= diastolicBloodPressureMmHg) {
    fail('Systolic pressure must exceed diastolic pressure.')
  }

  let note: string | undefined
  if (input.note !== undefined) {
    if (typeof input.note !== 'string' || input.note.trim().length > 240) {
      fail('Note is invalid.')
    }
    note = input.note.trim() || undefined
  }

  return {
    patientId: input.patientId.trim(),
    heartRateBpm: requiredNumber(input.heartRateBpm, 'Heart rate', 20, 220),
    temperatureC: requiredNumber(input.temperatureC, 'Temperature', 30, 45),
    oxygenSaturationPct: requiredNumber(
      input.oxygenSaturationPct,
      'Oxygen saturation',
      0,
      100,
    ),
    systolicBloodPressureMmHg,
    diastolicBloodPressureMmHg,
    ...(note ? { note } : {}),
  }
}

export function parseVitalList(value: unknown): VitalListInput {
  const input = asObject(value)
  const allowedFields = new Set([
    'patientId',
    'status',
    'page',
    'pageSize',
    'from',
    'to',
  ])

  if (Object.keys(input).some((key) => !allowedFields.has(key))) {
    fail('The request contains unsupported fields.')
  }
  if (typeof input.patientId !== 'string' || !input.patientId.trim()) {
    fail('Patient ID is required.')
  }

  const page = input.page === undefined ? 1 : input.page
  const pageSize = input.pageSize === undefined ? 20 : input.pageSize
  if (typeof page !== 'number' || !Number.isInteger(page) || page < 1) {
    fail('Page is invalid.')
  }
  if (
    typeof pageSize !== 'number' ||
    !Number.isInteger(pageSize) ||
    pageSize < 1 ||
    pageSize > 50
  ) {
    fail('Page size is invalid.')
  }
  if (
    input.status !== undefined &&
    input.status !== 'all' &&
    input.status !== 'valid' &&
    input.status !== 'voided'
  ) {
    fail('Status is invalid.')
  }

  return {
    patientId: input.patientId.trim(),
    status: input.status,
    page,
    pageSize,
    from: optionalDate(input.from, 'From date'),
    to: optionalDate(input.to, 'To date'),
  }
}
