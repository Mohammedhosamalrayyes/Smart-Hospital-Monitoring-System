import { FieldValue } from 'firebase-admin/firestore'
import type { AccessContext } from '../auth/authTypes.js'
import { adminDb } from '../users/userRepository.js'
import type { BuiltReport, ReportRequest } from './reportTypes.js'

export async function writeReportAudit(
  action: 'report_previewed' | 'report_generated',
  actor: AccessContext,
  request: ReportRequest,
  built: BuiltReport,
  generatedByteLength?: number,
) {
  await adminDb()
    .collection('auditLogs')
    .add({
      action,
      actorUid: actor.uid,
      actorRole: actor.role,
      targetType: 'report',
      reportType: request.reportType,
      selectedRange: request.filters.range,
      ...(built.audit.patientId ? { patientId: built.audit.patientId } : {}),
      ...(built.audit.patientNumber
        ? { patientNumber: built.audit.patientNumber }
        : {}),
      filterNames: Object.keys(request.filters).sort(),
      resultCount: built.preview.resultCount,
      truncated: built.preview.truncation.truncated,
      ...(generatedByteLength === undefined ? {} : { generatedByteLength }),
      success: true,
      createdAt: FieldValue.serverTimestamp(),
      schemaVersion: 1,
    })
}
