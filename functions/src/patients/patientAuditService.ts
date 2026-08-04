import { FieldValue, type Firestore } from 'firebase-admin/firestore'
import type { PatientAuditInput } from './patientTypes.js'

export async function writePatientAuditLog(
  db: Firestore,
  input: PatientAuditInput,
) {
  await db.collection('auditLogs').add({
    action: input.action,
    actorUid: input.actorUid,
    actorRole: input.actorRole,
    targetType: 'patient',
    targetId: input.patientId,
    changedFields: input.changedFields,
    success: true,
    createdAt: FieldValue.serverTimestamp(),
    schemaVersion: 1,
  })
}
