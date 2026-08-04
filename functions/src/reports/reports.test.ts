import { describe, expect, it } from 'vitest'
import { getReportCatalog } from './reportManagement.js'
import { getCatalogForRole } from './reportCatalog.js'
import { createReportPdf, reportFilename } from './pdf/reportPdf.js'
import { reportRowLimits } from './reportDataService.js'
import type { ReportPreview } from './reportTypes.js'
import { parseReportRequest } from './reportValidation.js'

const adminAuth = {
  uid: 'synthetic-admin',
  token: { role: 'admin', active: true, name: 'Synthetic Admin' },
}

describe('report permissions and validation', () => {
  it('denies unauthenticated and inactive catalog requests', () => {
    expect(() => getReportCatalog(null, {})).toThrow('Sign in')
    expect(() =>
      getReportCatalog(
        { uid: 'inactive', token: { role: 'nurse', active: false } },
        {},
      ),
    ).toThrow('inactive')
  })

  it('returns all four authorized reports to active staff roles', () => {
    for (const role of ['admin', 'doctor', 'nurse'] as const) {
      expect(getCatalogForRole(role)).toHaveLength(4)
    }
    expect(getReportCatalog(adminAuth, {}).generatedForRole).toBe('admin')
  })

  it('rejects unknown report types, fields, ranges, and patient IDs', () => {
    expect(() =>
      parseReportRequest({ reportType: 'unknown', filters: {} }),
    ).toThrow('Unsupported report type')
    expect(() =>
      parseReportRequest({
        reportType: 'alerts_report',
        filters: { range: 'all_time' },
      }),
    ).toThrow('Unsupported report date range')
    expect(() =>
      parseReportRequest({
        reportType: 'alerts_report',
        filters: { range: 'last_24_hours', role: 'admin' },
      }),
    ).toThrow('unsupported fields')
    expect(() =>
      parseReportRequest({
        reportType: 'vital_signs_history',
        filters: { range: 'last_7_days', patientId: '../patient' },
      }),
    ).toThrow('patient identifier')
  })

  it('rejects invalid filters and unsupported custom ranges over 30 days', () => {
    expect(() =>
      parseReportRequest({
        reportType: 'alerts_report',
        filters: { range: 'last_7_days', severity: 'urgent' },
      }),
    ).toThrow('severity')
    expect(() =>
      parseReportRequest({
        reportType: 'alerts_report',
        filters: { range: 'last_7_days', status: 'deleted' },
      }),
    ).toThrow('status')
    expect(() =>
      parseReportRequest({
        reportType: 'alerts_report',
        filters: {
          range: 'custom',
          start: '2026-01-01',
          end: '2026-03-01',
        },
      }),
    ).toThrow()
  })

  it('rejects client-controlled actor, timestamp, data, and filename fields', () => {
    for (const field of [
      'role',
      'actorUid',
      'generatedAt',
      'reportData',
      'filename',
    ]) {
      expect(() =>
        parseReportRequest({
          reportType: 'operational_monitoring_summary',
          filters: { range: 'last_24_hours' },
          [field]: 'client-value',
        }),
      ).toThrow('unsupported')
    }
  })

  it('exposes the required hard report row limits', () => {
    expect(reportRowLimits).toMatchObject({
      vitalHistory: 300,
      alerts: 300,
      patientReadings: 50,
      patientAlerts: 50,
      patientSimulations: 20,
    })
  })
})

describe('server PDF generation', () => {
  const preview: ReportPreview = {
    reportType: 'vital_signs_history',
    title: 'Vital Signs History',
    generatedAt: '2026-07-19T12:00:00.000Z',
    generatedByRole: 'nurse',
    appliedFilters: {
      patient: 'SYN-000001',
      range: 'Last 30 days',
    },
    summary: [
      { label: 'Patient number', value: 'SYN-000001' },
      { label: 'Rows returned', value: 80 },
    ],
    sections: [
      {
        title: 'Vital-sign history',
        columns: [
          { key: 'recordedAt', label: 'Recorded' },
          { key: 'heartRate', label: 'HR' },
          { key: 'status', label: 'Status' },
        ],
        rows: Array.from({ length: 80 }, (_, index) => ({
          recordedAt: `2026-07-19T11:${String(index % 60).padStart(2, '0')}:00.000Z`,
          heartRate: 70 + (index % 5),
          status: 'valid',
        })),
        emptyMessage: 'No rows.',
      },
    ],
    resultCount: 80,
    truncation: { truncated: false, appliedLimits: { vitalSigns: 300 } },
    disclaimers: [
      'University project demonstration.',
      'Synthetic data only.',
      'Not medical advice.',
      'Not for real clinical decision-making.',
    ],
  }

  it('creates a valid non-empty multipage PDF with safe notices', async () => {
    const pdf = await createReportPdf(preview)
    const content = pdf.toString('latin1')
    expect(pdf.subarray(0, 5).toString()).toBe('%PDF-')
    expect(pdf.byteLength).toBeGreaterThan(5000)
    expect((content.match(/\/Type \/Page\b/g) ?? []).length).toBeGreaterThan(1)
    expect(content).toContain('Vital Signs History')
    expect(content).toContain('SYNTHETIC DATA - NOT FOR CLINICAL USE')
    expect(content).toContain('Not medical advice')
    expect(content).not.toContain('password')
    expect(content).not.toContain('token')
  })

  it('creates sanitized bounded filenames without raw display names', () => {
    const filename = reportFilename(
      'patient_monitoring_summary',
      preview.generatedAt,
      'SYN/000001: Unsafe Name',
    )
    expect(filename).toBe(
      'patient-monitoring-syn-000001-unsafe-name-2026-07-19.pdf',
    )
    expect(filename).toMatch(/^[a-z0-9-]+\.pdf$/)
    expect(filename.length).toBeLessThanOrEqual(100)
    expect(filename).not.toContain('Synthetic Test Patient')
  })
})
