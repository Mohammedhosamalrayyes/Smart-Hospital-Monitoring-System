import {
  FieldValue,
  type Firestore,
  type QueryDocumentSnapshot,
} from 'firebase-admin/firestore'
import { adminDb } from '../users/userRepository.js'
import { patientNotFound } from './patientErrors.js'
import { normalizePatientText } from './patientValidation.js'
import type {
  PatientInput,
  PatientListInput,
  PatientListResult,
  PatientRecord,
  UpdatePatientInput,
} from './patientTypes.js'

function fromSnapshot(snapshot: QueryDocumentSnapshot): PatientRecord {
  const data = snapshot.data() as Record<string, unknown>
  const status = data.status

  return {
    id: snapshot.id,
    syntheticPatientCode:
      typeof data.syntheticPatientCode === 'string'
        ? data.syntheticPatientCode
        : '',
    displayName:
      typeof data.displayName === 'string'
        ? data.displayName
        : 'Synthetic Patient',
    normalizedSearch:
      typeof data.normalizedSearch === 'string' ? data.normalizedSearch : '',
    ageBand:
      data.ageBand === 'pediatric' || data.ageBand === 'senior'
        ? data.ageBand
        : 'adult',
    ward: typeof data.ward === 'string' ? data.ward : '',
    bedNumber: typeof data.bedNumber === 'string' ? data.bedNumber : '',
    status:
      status === 'stable' ||
      status === 'critical' ||
      status === 'discharged' ||
      status === 'archived'
        ? status
        : 'admitted',
    assignedDoctorUid:
      typeof data.assignedDoctorUid === 'string'
        ? data.assignedDoctorUid
        : null,
    assignedNurseUid:
      typeof data.assignedNurseUid === 'string' ? data.assignedNurseUid : null,
    diagnosisSummary:
      typeof data.diagnosisSummary === 'string' ? data.diagnosisSummary : '',
    isSynthetic: true,
    createdAt: data.createdAt ?? null,
    updatedAt: data.updatedAt ?? null,
    createdBy: typeof data.createdBy === 'string' ? data.createdBy : 'system',
    updatedBy: typeof data.updatedBy === 'string' ? data.updatedBy : 'system',
    archivedAt: data.archivedAt ?? null,
    schemaVersion: 1,
  }
}

export function patientDb() {
  return adminDb()
}

export async function getPatient(db: Firestore, id: string) {
  const snapshot = await db.collection('patients').doc(id).get()
  if (!snapshot.exists) throw patientNotFound()
  return fromSnapshot(snapshot as QueryDocumentSnapshot)
}

export async function listPatients(
  db: Firestore,
  input: PatientListInput,
): Promise<PatientListResult> {
  const snapshot = await db.collection('patients').get()
  const search = normalizePatientText(input.search ?? '').toLowerCase()
  const ward = normalizePatientText(input.ward ?? '').toLowerCase()
  const patients = snapshot.docs
    .map((document) => fromSnapshot(document))
    .filter(
      (patient) =>
        patient.isSynthetic &&
        (!input.status ||
          input.status === 'all' ||
          patient.status === input.status) &&
        (!ward || patient.ward.toLowerCase() === ward) &&
        (!search || patient.normalizedSearch.includes(search)),
    )
    .sort((a, b) =>
      a.syntheticPatientCode.localeCompare(b.syntheticPatientCode),
    )
  const page = input.page ?? 1
  const pageSize = input.pageSize ?? 10
  const start = (page - 1) * pageSize

  return {
    patients: patients.slice(start, start + pageSize),
    page,
    pageSize,
    total: patients.length,
    hasNextPage: start + pageSize < patients.length,
  }
}

export async function createPatient(
  db: Firestore,
  input: PatientInput,
  actorUid: string,
) {
  const reference = db.collection('patients').doc()
  const syntheticPatientCode = `SYN-${reference.id.slice(0, 12).toUpperCase()}`
  await reference.create({
    ...input,
    syntheticPatientCode,
    normalizedSearch:
      `${syntheticPatientCode} ${input.displayName}`.toLowerCase(),
    isSynthetic: true,
    createdAt: FieldValue.serverTimestamp(),
    updatedAt: FieldValue.serverTimestamp(),
    createdBy: actorUid,
    updatedBy: actorUid,
    archivedAt: null,
    schemaVersion: 1,
  })
  return getPatient(db, reference.id)
}

export async function updatePatient(
  db: Firestore,
  input: UpdatePatientInput,
  actorUid: string,
  fields: (keyof PatientInput)[],
) {
  const updates: Record<string, unknown> = {
    updatedAt: FieldValue.serverTimestamp(),
    updatedBy: actorUid,
  }
  for (const field of fields) updates[field] = input[field]
  if (fields.includes('displayName')) {
    updates.normalizedSearch =
      `${input.syntheticPatientCode} ${input.displayName}`.toLowerCase()
  }
  await db.collection('patients').doc(input.id).update(updates)
  return getPatient(db, input.id)
}

export async function archivePatient(
  db: Firestore,
  id: string,
  actorUid: string,
) {
  await db.collection('patients').doc(id).update({
    status: 'archived',
    archivedAt: FieldValue.serverTimestamp(),
    updatedAt: FieldValue.serverTimestamp(),
    updatedBy: actorUid,
  })
  return getPatient(db, id)
}

export async function restorePatient(
  db: Firestore,
  id: string,
  actorUid: string,
) {
  await db.collection('patients').doc(id).update({
    status: 'admitted',
    archivedAt: null,
    updatedAt: FieldValue.serverTimestamp(),
    updatedBy: actorUid,
  })
  return getPatient(db, id)
}
