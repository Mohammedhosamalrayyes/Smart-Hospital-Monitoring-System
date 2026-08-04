import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ToastProvider } from '../ui/ToastProvider'
import { ReportsPage } from './ReportsPage'

const reportMocks = vi.hoisted(() => ({
  getReportCatalog: vi.fn(),
  previewReport: vi.fn(),
  generatePdfReport: vi.fn(),
  downloadPdf: vi.fn(),
}))
const patientMocks = vi.hoisted(() => ({
  listManagedPatients: vi.fn(),
}))

vi.mock('../services/reports', () => reportMocks)
vi.mock('../services/patients', () => patientMocks)

const reports = [
  {
    type: 'patient_monitoring_summary',
    title: 'Patient Monitoring Summary',
    purpose: 'Summarizes a synthetic patient.',
    allowedRoles: ['admin', 'doctor', 'nurse'],
    requiredFilters: ['patientId', 'range'],
    filterDefinitions: [],
    syntheticOnly: true,
  },
  {
    type: 'operational_monitoring_summary',
    title: 'Operational Monitoring Summary',
    purpose: 'Summarizes synthetic operations.',
    allowedRoles: ['admin', 'doctor', 'nurse'],
    requiredFilters: ['range'],
    filterDefinitions: [],
    syntheticOnly: true,
  },
] as const

const preview = {
  reportType: 'patient_monitoring_summary',
  title: 'Patient Monitoring Summary',
  generatedAt: '2026-07-19T12:00:00.000Z',
  generatedByRole: 'nurse',
  appliedFilters: { patient: 'SYN-000001', range: 'Last 24 hours' },
  summary: [
    { label: 'Patient number', value: 'SYN-000001' },
    { label: 'Reading count in range', value: 1 },
  ],
  sections: [
    {
      title: 'Recent vital-sign readings',
      columns: [
        { key: 'recordedAt', label: 'Recorded' },
        { key: 'heartRate', label: 'HR' },
      ],
      rows: [{ recordedAt: '2026-07-19T11:00:00.000Z', heartRate: 72 }],
      emptyMessage: 'No readings.',
    },
  ],
  resultCount: 1,
  truncation: { truncated: true, appliedLimits: { recentReadings: 50 } },
  disclaimers: [
    'University project demonstration.',
    'Synthetic data only.',
    'Not medical advice.',
    'Not for real clinical decision-making.',
  ],
} as const

function renderReportsPage() {
  return render(
    <ToastProvider>
      <ReportsPage />
    </ToastProvider>,
  )
}

describe('ReportsPage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    reportMocks.getReportCatalog.mockResolvedValue({
      generatedForRole: 'nurse',
      reports,
    })
    patientMocks.listManagedPatients.mockResolvedValue({
      patients: [
        {
          id: 'patient-1',
          syntheticPatientCode: 'SYN-000001',
          displayName: 'Synthetic Report Patient',
          status: 'stable',
        },
      ],
      page: 1,
      pageSize: 50,
      total: 1,
      hasNextPage: false,
    })
    reportMocks.previewReport.mockResolvedValue(preview)
    reportMocks.generatePdfReport.mockResolvedValue({
      filename: 'patient-monitoring-syn-000001-2026-07-19.pdf',
      mimeType: 'application/pdf',
      base64Data: 'JVBERi0=',
      byteLength: 2048,
      reportType: 'patient_monitoring_summary',
      generatedAt: '2026-07-19T12:00:00.000Z',
      truncated: false,
      checksum: 'a'.repeat(64),
    })
  })

  it('renders the server-authorized catalog and accessible filters', async () => {
    renderReportsPage()
    expect(screen.getByRole('heading', { name: 'Reports' })).toBeInTheDocument()
    expect(
      await screen.findByRole('heading', {
        name: 'Patient Monitoring Summary',
      }),
    ).toBeInTheDocument()
    expect(screen.getByLabelText('Synthetic patient')).toBeInTheDocument()
    expect(screen.getByLabelText('Date range')).toBeInTheDocument()
  })

  it('validates patient selection, previews bounded rows, and warns on truncation', async () => {
    const user = userEvent.setup()
    renderReportsPage()
    await screen.findByLabelText('Synthetic patient')
    await user.click(screen.getByRole('button', { name: 'Preview report' }))
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Select a synthetic patient',
    )
    await user.selectOptions(
      screen.getByLabelText('Synthetic patient'),
      'patient-1',
    )
    await user.click(screen.getByRole('button', { name: 'Preview report' }))
    expect(
      await screen.findByRole('heading', {
        name: 'Recent vital-sign readings',
      }),
    ).toBeInTheDocument()
    expect(screen.getByText(/Results were truncated/)).toBeInTheDocument()
    expect(reportMocks.previewReport).toHaveBeenCalledWith({
      reportType: 'patient_monitoring_summary',
      filters: { range: 'last_24_hours', patientId: 'patient-1' },
    })
  })

  it('generates only on explicit action, blocks duplicate submissions, and downloads safely', async () => {
    const user = userEvent.setup()
    let resolveGeneration: ((value: unknown) => void) | undefined
    reportMocks.generatePdfReport.mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveGeneration = resolve
        }),
    )
    renderReportsPage()
    await screen.findByLabelText('Synthetic patient')
    await user.selectOptions(
      screen.getByLabelText('Synthetic patient'),
      'patient-1',
    )
    expect(reportMocks.generatePdfReport).not.toHaveBeenCalled()
    const button = screen.getByRole('button', { name: 'Generate PDF' })
    await user.click(button)
    expect(reportMocks.generatePdfReport).toHaveBeenCalledTimes(1)
    expect(
      screen.getByRole('button', { name: 'Generating PDF...' }),
    ).toBeDisabled()
    await user.click(screen.getByRole('button', { name: 'Generating PDF...' }))
    expect(reportMocks.generatePdfReport).toHaveBeenCalledTimes(1)
    resolveGeneration?.({
      filename: 'patient-monitoring-syn-000001-2026-07-19.pdf',
      mimeType: 'application/pdf',
      base64Data: 'JVBERi0=',
      byteLength: 2048,
      reportType: 'patient_monitoring_summary',
      generatedAt: '2026-07-19T12:00:00.000Z',
      truncated: false,
      checksum: 'a'.repeat(64),
    })
    await waitFor(() =>
      expect(reportMocks.downloadPdf).toHaveBeenCalledTimes(1),
    )
    expect(await screen.findByRole('status')).toHaveTextContent('Downloaded')
  })
})
