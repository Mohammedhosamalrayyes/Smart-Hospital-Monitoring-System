import { httpsCallable } from 'firebase/functions'
import { functions } from '../config/firebase'

export type ReportType =
  | 'patient_monitoring_summary'
  | 'vital_signs_history'
  | 'alerts_report'
  | 'operational_monitoring_summary'
export type ReportRange = 'last_24_hours' | 'last_7_days' | 'last_30_days'
export type ReportFilters = {
  range: ReportRange
  patientId?: string
  severity?: 'all' | 'low' | 'medium' | 'high' | 'critical'
  status?: 'all' | 'new' | 'acknowledged' | 'resolved'
  source?: 'all' | 'manual' | 'simulation'
  readingStatus?: 'all' | 'valid' | 'voided'
}
export type ReportRequest = {
  reportType: ReportType
  filters: ReportFilters
}
export type ReportCatalogEntry = {
  type: ReportType
  title: string
  purpose: string
  allowedRoles: Array<'admin' | 'doctor' | 'nurse'>
  requiredFilters: string[]
  filterDefinitions: Array<{
    name: string
    label: string
    type: 'patient' | 'select'
    required: boolean
    options?: Array<{ value: string; label: string }>
  }>
  syntheticOnly: true
}
export type ReportPreview = {
  reportType: ReportType
  title: string
  generatedAt: string
  generatedByRole: 'admin' | 'doctor' | 'nurse'
  appliedFilters: Record<string, string>
  summary: Array<{ label: string; value: string | number }>
  sections: Array<{
    title: string
    columns: Array<{ key: string; label: string; width?: number }>
    rows: Array<Record<string, string | number | null>>
    emptyMessage: string
  }>
  resultCount: number
  truncation: {
    truncated: boolean
    appliedLimits: Record<string, number>
  }
  disclaimers: string[]
}
export type PdfReportResponse = {
  filename: string
  mimeType: 'application/pdf'
  base64Data: string
  byteLength: number
  reportType: ReportType
  generatedAt: string
  truncated: boolean
  checksum: string
}

export async function getReportCatalog() {
  return (
    await httpsCallable<
      Record<string, never>,
      {
        generatedForRole: 'admin' | 'doctor' | 'nurse'
        reports: ReportCatalogEntry[]
      }
    >(
      functions,
      'getReportCatalogCallable',
    )({})
  ).data
}

export async function previewReport(request: ReportRequest) {
  return (
    await httpsCallable<ReportRequest, ReportPreview>(
      functions,
      'previewReportCallable',
    )(request)
  ).data
}

export async function generatePdfReport(request: ReportRequest) {
  return (
    await httpsCallable<ReportRequest, PdfReportResponse>(
      functions,
      'generatePdfReportCallable',
    )(request)
  ).data
}

export function downloadPdf(response: PdfReportResponse) {
  if (
    response.mimeType !== 'application/pdf' ||
    !/^[a-z0-9-]+\.pdf$/.test(response.filename) ||
    response.filename.length > 100
  ) {
    throw new Error('REPORT_UNSAFE_DOWNLOAD')
  }
  const binary = window.atob(response.base64Data)
  const bytes = new Uint8Array(binary.length)
  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index)
  }
  const url = URL.createObjectURL(
    new Blob([bytes], { type: 'application/pdf' }),
  )
  try {
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = response.filename
    anchor.rel = 'noopener'
    document.body.append(anchor)
    anchor.click()
    anchor.remove()
  } finally {
    URL.revokeObjectURL(url)
  }
}
