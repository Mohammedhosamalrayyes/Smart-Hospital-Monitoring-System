import { createHash } from 'node:crypto'
import { HttpsError } from 'firebase-functions/v2/https'
import { buildAccessContext } from '../auth/accessContext.js'
import type { CallableAuthContext } from '../auth/authTypes.js'
import { getCatalogForRole, roleCanAccessReport } from './reportCatalog.js'
import { writeReportAudit } from './reportAuditService.js'
import { buildReport } from './reportDataService.js'
import { createReportPdf, reportFilename } from './pdf/reportPdf.js'
import type { PdfReportResponse } from './reportTypes.js'
import { parseCatalogRequest, parseReportRequest } from './reportValidation.js'

function activeCaller(auth: CallableAuthContext | null | undefined) {
  return buildAccessContext(auth)
}

function authorize(
  role: ReturnType<typeof activeCaller>['role'],
  reportType: Parameters<typeof roleCanAccessReport>[1],
) {
  if (!roleCanAccessReport(role, reportType)) {
    throw new HttpsError(
      'permission-denied',
      'You cannot access this report type.',
    )
  }
}

export function getReportCatalog(
  auth: CallableAuthContext | null | undefined,
  data: unknown,
) {
  const caller = activeCaller(auth)
  parseCatalogRequest(data)
  return {
    generatedForRole: caller.role,
    reports: getCatalogForRole(caller.role),
  }
}

export async function previewReport(
  auth: CallableAuthContext | null | undefined,
  data: unknown,
) {
  const caller = activeCaller(auth)
  const request = parseReportRequest(data)
  authorize(caller.role, request.reportType)
  const built = await buildReport(caller.role, request)
  await writeReportAudit('report_previewed', caller, request, built)
  return built.preview
}

export async function generatePdfReport(
  auth: CallableAuthContext | null | undefined,
  data: unknown,
): Promise<PdfReportResponse> {
  const caller = activeCaller(auth)
  const request = parseReportRequest(data)
  authorize(caller.role, request.reportType)

  // Report data is queried again from trusted storage. Preview payloads are never accepted.
  const built = await buildReport(caller.role, request)
  const pdf = await createReportPdf(built.preview)
  const response: PdfReportResponse = {
    filename: reportFilename(
      request.reportType,
      built.preview.generatedAt,
      built.audit.patientNumber,
    ),
    mimeType: 'application/pdf',
    base64Data: pdf.toString('base64'),
    byteLength: pdf.byteLength,
    reportType: request.reportType,
    generatedAt: built.preview.generatedAt,
    truncated: built.preview.truncation.truncated,
    checksum: createHash('sha256').update(pdf).digest('hex'),
  }
  await writeReportAudit(
    'report_generated',
    caller,
    request,
    built,
    pdf.byteLength,
  )
  return response
}
