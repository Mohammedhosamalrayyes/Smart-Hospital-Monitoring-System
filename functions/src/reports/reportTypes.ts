import type { AuthRole } from '../auth/authTypes.js'

export const reportTypes = [
  'patient_monitoring_summary',
  'vital_signs_history',
  'alerts_report',
  'operational_monitoring_summary',
] as const

export const reportRanges = [
  'last_24_hours',
  'last_7_days',
  'last_30_days',
] as const

export type ReportType = (typeof reportTypes)[number]
export type ReportRange = (typeof reportRanges)[number]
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
  allowedRoles: AuthRole[]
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

export type ReportColumn = {
  key: string
  label: string
  width?: number
}

export type ReportCell = string | number | null

export type ReportSection = {
  title: string
  columns: ReportColumn[]
  rows: Array<Record<string, ReportCell>>
  emptyMessage: string
}

export type ReportPreview = {
  reportType: ReportType
  title: string
  generatedAt: string
  generatedByRole: AuthRole
  appliedFilters: Record<string, string>
  summary: Array<{ label: string; value: string | number }>
  sections: ReportSection[]
  resultCount: number
  truncation: {
    truncated: boolean
    appliedLimits: Record<string, number>
  }
  disclaimers: string[]
}

export type BuiltReport = {
  preview: ReportPreview
  audit: {
    patientId?: string
    patientNumber?: string
  }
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

export const reportDisclaimers = [
  'University project demonstration.',
  'Synthetic data only.',
  'Not medical advice.',
  'Not for real clinical decision-making.',
] as const
