import { FieldValue, type Firestore } from 'firebase-admin/firestore'
import type { AuditLogInput } from './userTypes.js'

export async function writeUserAuditLog(db: Firestore, input: AuditLogInput) {
  await db.collection('auditLogs').add({
    action: input.action,
    actorUid: input.actorUid,
    targetType: 'user',
    targetId: input.targetId,
    timestamp: FieldValue.serverTimestamp(),
    changedFields: input.changedFields,
    success: input.success,
    schemaVersion: 1,
  })
}
