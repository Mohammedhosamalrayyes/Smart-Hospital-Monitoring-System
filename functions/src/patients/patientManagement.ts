import { HttpsError } from 'firebase-functions/v2/https'
import { buildAccessContext } from '../auth/accessContext.js'
import type { CallableAuthContext } from '../auth/authTypes.js'
import { writePatientAuditLog } from './patientAuditService.js'
import { patientPermissionDenied } from './patientErrors.js'
import {
  archivePatient,
  createPatient,
  getPatient,
  listPatients,
  patientDb,
  restorePatient,
  updatePatient,
} from './patientRepository.js'
import {
  parseCreatePatientInput,
  parsePatientId,
  parsePatientListInput,
  parseUpdatePatientInput,
} from './patientValidation.js'
import type { PatientInput } from './patientTypes.js'

function staff(auth: CallableAuthContext | null | undefined) {
  const context = buildAccessContext(auth)
  if (!context.active || !['admin', 'doctor', 'nurse'].includes(context.role))
    throw patientPermissionDenied()
  return context
}

function rethrow(error: unknown): never {
  if (error instanceof HttpsError) throw error
  throw new HttpsError(
    'internal',
    'The patient operation could not be completed.',
  )
}

export async function listManagedPatients(
  auth: CallableAuthContext | null | undefined,
  data: unknown,
) {
  try {
    staff(auth)
    return listPatients(patientDb(), parsePatientListInput(data))
  } catch (error) {
    rethrow(error)
  }
}

export async function getManagedPatient(
  auth: CallableAuthContext | null | undefined,
  data: unknown,
) {
  try {
    staff(auth)
    return getPatient(patientDb(), parsePatientId(data))
  } catch (error) {
    rethrow(error)
  }
}

export async function createManagedPatient(
  auth: CallableAuthContext | null | undefined,
  data: unknown,
) {
  try {
    const context = staff(auth)
    if (context.role !== 'admin' && context.role !== 'nurse')
      throw patientPermissionDenied()
    const patient = await createPatient(
      patientDb(),
      parseCreatePatientInput(data),
      context.uid,
    )
    await writePatientAuditLog(patientDb(), {
      action: 'patient_created',
      actorUid: context.uid,
      actorRole: context.role,
      patientId: patient.id,
      changedFields: [
        'syntheticPatientCode',
        'displayName',
        'ageBand',
        'ward',
        'bedNumber',
        'status',
        'assignedDoctorUid',
        'assignedNurseUid',
        'diagnosisSummary',
      ],
    })
    return patient
  } catch (error) {
    rethrow(error)
  }
}

const nurseFields: (keyof PatientInput)[] = [
  'ward',
  'bedNumber',
  'status',
  'assignedNurseUid',
]
const doctorFields: (keyof PatientInput)[] = ['status', 'diagnosisSummary']
const adminFields: (keyof PatientInput)[] = [
  'displayName',
  'ageBand',
  'ward',
  'bedNumber',
  'status',
  'assignedDoctorUid',
  'assignedNurseUid',
  'diagnosisSummary',
]

export async function updateManagedPatient(
  auth: CallableAuthContext | null | undefined,
  data: unknown,
) {
  try {
    const context = staff(auth)
    const input = parseUpdatePatientInput(data)
    const fields =
      context.role === 'admin'
        ? adminFields
        : context.role === 'nurse'
          ? nurseFields
          : doctorFields
    const current = await getPatient(patientDb(), input.id)
    for (const field of Object.keys(input) as (keyof PatientInput | 'id')[]) {
      if (
        field !== 'id' &&
        !fields.includes(field) &&
        input[field] !== current[field]
      ) {
        throw patientPermissionDenied()
      }
    }
    const patient = await updatePatient(patientDb(), input, context.uid, fields)
    await writePatientAuditLog(patientDb(), {
      action: 'patient_updated',
      actorUid: context.uid,
      actorRole: context.role,
      patientId: patient.id,
      changedFields: fields,
    })
    return patient
  } catch (error) {
    rethrow(error)
  }
}

export async function archiveManagedPatient(
  auth: CallableAuthContext | null | undefined,
  data: unknown,
) {
  try {
    const context = staff(auth)
    if (context.role !== 'admin') throw patientPermissionDenied()
    const patient = await archivePatient(
      patientDb(),
      parsePatientId(data),
      context.uid,
    )
    await writePatientAuditLog(patientDb(), {
      action: 'patient_archived',
      actorUid: context.uid,
      actorRole: context.role,
      patientId: patient.id,
      changedFields: ['status', 'archivedAt'],
    })
    return patient
  } catch (error) {
    rethrow(error)
  }
}

export async function restoreManagedPatient(
  auth: CallableAuthContext | null | undefined,
  data: unknown,
) {
  try {
    const context = staff(auth)
    if (context.role !== 'admin') throw patientPermissionDenied()
    const patient = await restorePatient(
      patientDb(),
      parsePatientId(data),
      context.uid,
    )
    await writePatientAuditLog(patientDb(), {
      action: 'patient_restored',
      actorUid: context.uid,
      actorRole: context.role,
      patientId: patient.id,
      changedFields: ['status', 'archivedAt'],
    })
    return patient
  } catch (error) {
    rethrow(error)
  }
}
