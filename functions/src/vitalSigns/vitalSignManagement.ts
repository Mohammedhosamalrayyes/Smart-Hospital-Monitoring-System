import { FieldValue } from 'firebase-admin/firestore'
import { HttpsError } from 'firebase-functions/v2/https'
import { buildAccessContext } from '../auth/accessContext.js'
import type { CallableAuthContext } from '../auth/authTypes.js'
import { generateAlertsForVitalReading } from '../alerts/alertManagement.js'
import { adminDb } from '../users/userRepository.js'
import { parseVitalInput, parseVitalList } from './vitalSignValidation.js'

type VitalDocument = Record<string, unknown> & {
  id: string
  patientId: string
  patientNumber: string
  recordedAt?: unknown
  readingStatus: 'valid' | 'voided'
}

type TrustedVitalOptions = {
  source: 'manual' | 'simulation'
  simulationSessionId?: string
  readingId?: string
}

function requireActiveCaller(auth: CallableAuthContext | null | undefined) {
  const caller = buildAccessContext(auth)

  if (!caller.active) {
    throw new HttpsError(
      'permission-denied',
      'An active staff account is required.',
    )
  }

  return caller
}

function requireRole(role: string, allowedRoles: string[]) {
  if (!allowedRoles.includes(role)) {
    throw new HttpsError(
      'permission-denied',
      'You cannot perform this vital-sign operation.',
    )
  }
}

function timestampValue(value: unknown) {
  return typeof (value as { toMillis?: unknown })?.toMillis === 'function'
    ? (value as { toMillis: () => number }).toMillis()
    : 0
}

async function getActiveSyntheticPatient(patientId: string) {
  const snapshot = await adminDb().collection('patients').doc(patientId).get()
  const patient = snapshot.data()

  if (
    !snapshot.exists ||
    patient?.isSynthetic !== true ||
    patient.status === 'archived'
  ) {
    throw new HttpsError(
      'failed-precondition',
      'A synthetic active patient is required.',
    )
  }

  return patient as { syntheticPatientCode: string }
}

async function writeAudit(
  action: string,
  actorUid: string,
  actorRole: string,
  patientId: string,
  readingId: string,
) {
  await adminDb().collection('auditLogs').add({
    action,
    actorUid,
    actorRole,
    targetType: 'vitalSign',
    targetId: readingId,
    patientId,
    changedFields: [],
    success: true,
    createdAt: FieldValue.serverTimestamp(),
    schemaVersion: 1,
  })
}

async function updateSummaryFromReading(reading: VitalDocument) {
  await adminDb()
    .collection('patientVitalSummaries')
    .doc(reading.patientId)
    .set({
      id: reading.id,
      patientId: reading.patientId,
      patientNumber: reading.patientNumber,
      latestReadingId: reading.id,
      heartRateBpm: reading.heartRateBpm,
      temperatureC: reading.temperatureC,
      oxygenSaturationPct: reading.oxygenSaturationPct,
      systolicBloodPressureMmHg: reading.systolicBloodPressureMmHg,
      diastolicBloodPressureMmHg: reading.diastolicBloodPressureMmHg,
      recordedAt: reading.recordedAt ?? FieldValue.serverTimestamp(),
      recordedBy: reading.recordedBy,
      recordedByRole: reading.recordedByRole,
      readingStatus: 'valid',
      isSynthetic: true,
      updatedAt: FieldValue.serverTimestamp(),
      schemaVersion: 1,
    })
}

export async function recordTrustedVitalSigns(
  caller: ReturnType<typeof requireActiveCaller>,
  input: ReturnType<typeof parseVitalInput>,
  options: TrustedVitalOptions,
) {
  const patient = await getActiveSyntheticPatient(input.patientId)
  const reference = options.readingId
    ? adminDb().collection('vitalSigns').doc(options.readingId)
    : adminDb().collection('vitalSigns').doc()
  if (options.readingId && (await reference.get()).exists) {
    return {
      id: reference.id,
      patientId: input.patientId,
      patientNumber: patient.syntheticPatientCode,
    }
  }
  const reading = {
    ...input,
    id: reference.id,
    patientNumber: patient.syntheticPatientCode,
    recordedAt: FieldValue.serverTimestamp(),
    recordedBy: caller.uid,
    recordedByRole: caller.role,
    source: options.source,
    ...(options.simulationSessionId
      ? { simulationSessionId: options.simulationSessionId }
      : {}),
    isSynthetic: true,
    schemaVersion: 1,
    readingStatus: 'valid' as const,
    voidedAt: null,
    voidedBy: null,
    voidReason: null,
  }

  await reference.create(reading)
  await updateSummaryFromReading(reading)
  await writeAudit(
    'vital_sign_recorded',
    caller.uid,
    caller.role,
    input.patientId,
    reference.id,
  )
  await generateAlertsForVitalReading(reading, caller.uid, caller.role)

  return {
    id: reference.id,
    patientId: input.patientId,
    patientNumber: patient.syntheticPatientCode,
  }
}

export async function recordVitalSigns(
  auth: CallableAuthContext | null | undefined,
  data: unknown,
) {
  const caller = requireActiveCaller(auth)
  requireRole(caller.role, ['admin', 'nurse'])
  return recordTrustedVitalSigns(caller, parseVitalInput(data), {
    source: 'manual',
  })
}

export async function getLatestVitalSigns(
  auth: CallableAuthContext | null | undefined,
  data: unknown,
) {
  requireActiveCaller(auth)
  const input = parseVitalList(data)
  const snapshot = await adminDb()
    .collection('patientVitalSummaries')
    .doc(input.patientId)
    .get()

  return snapshot.exists ? snapshot.data() : null
}

export async function listPatientVitalSigns(
  auth: CallableAuthContext | null | undefined,
  data: unknown,
) {
  requireActiveCaller(auth)
  const input = parseVitalList(data)
  const snapshot = await adminDb()
    .collection('vitalSigns')
    .where('patientId', '==', input.patientId)
    .get()
  const readings = snapshot.docs
    .map((document) => document.data() as VitalDocument)
    .filter(
      (reading) =>
        !input.status ||
        input.status === 'all' ||
        reading.readingStatus === input.status,
    )
    .filter(
      (reading) =>
        !input.from ||
        timestampValue(reading.recordedAt) >= new Date(input.from).getTime(),
    )
    .filter(
      (reading) =>
        !input.to ||
        timestampValue(reading.recordedAt) <= new Date(input.to).getTime(),
    )
    .sort(
      (left, right) =>
        timestampValue(right.recordedAt) - timestampValue(left.recordedAt),
    )
  const start = (input.page - 1) * input.pageSize

  return {
    readings: readings.slice(start, start + input.pageSize),
    page: input.page,
    pageSize: input.pageSize,
    total: readings.length,
    hasNextPage: start + input.pageSize < readings.length,
  }
}

export async function voidVitalSignReading(
  auth: CallableAuthContext | null | undefined,
  data: unknown,
) {
  const caller = requireActiveCaller(auth)
  requireRole(caller.role, ['admin'])

  if (typeof data !== 'object' || data === null || Array.isArray(data)) {
    throw new HttpsError(
      'invalid-argument',
      'A reading ID and safe void reason are required.',
    )
  }

  const input = data as Record<string, unknown>
  if (
    Object.keys(input).some((key) => !['id', 'reason'].includes(key)) ||
    typeof input.id !== 'string' ||
    typeof input.reason !== 'string' ||
    !input.reason.trim() ||
    input.reason.trim().length > 240
  ) {
    throw new HttpsError(
      'invalid-argument',
      'A reading ID and safe void reason are required.',
    )
  }

  const reference = adminDb().collection('vitalSigns').doc(input.id)
  const snapshot = await reference.get()
  if (!snapshot.exists) {
    throw new HttpsError('not-found', 'Reading not found.')
  }

  const reading = snapshot.data() as VitalDocument
  if (reading.readingStatus === 'voided') {
    return { id: reference.id, readingStatus: 'voided' }
  }

  await reference.update({
    readingStatus: 'voided',
    voidedAt: FieldValue.serverTimestamp(),
    voidedBy: caller.uid,
    voidReason: input.reason.trim(),
  })

  const validReadings = await adminDb()
    .collection('vitalSigns')
    .where('patientId', '==', reading.patientId)
    .where('readingStatus', '==', 'valid')
    .get()
  const replacement = validReadings.docs
    .filter((document) => document.id !== reference.id)
    .map((document) => document.data() as VitalDocument)
    .sort(
      (left, right) =>
        timestampValue(right.recordedAt) - timestampValue(left.recordedAt),
    )[0]

  if (replacement) {
    await updateSummaryFromReading(replacement)
  } else {
    await adminDb()
      .collection('patientVitalSummaries')
      .doc(reading.patientId)
      .delete()
  }

  await writeAudit(
    'vital_sign_voided',
    caller.uid,
    caller.role,
    reading.patientId,
    reference.id,
  )
  await writeAudit(
    'vital_summary_recalculated',
    caller.uid,
    caller.role,
    reading.patientId,
    reference.id,
  )

  return { id: reference.id, readingStatus: 'voided' }
}
