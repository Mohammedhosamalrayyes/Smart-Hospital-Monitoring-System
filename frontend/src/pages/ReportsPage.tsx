import { useCallback, useEffect, useMemo, useState } from 'react'
import { listManagedPatients, type PatientRecord } from '../services/patients'
import {
  downloadPdf,
  generatePdfReport,
  getReportCatalog,
  previewReport,
  type ReportCatalogEntry,
  type ReportFilters,
  type ReportPreview,
  type ReportRange,
  type ReportRequest,
  type ReportType,
} from '../services/reports'
import { useToast } from '../ui/ToastProvider'
import {
  faBell,
  faFileMedical,
  faHeartbeat,
  faHospitalUser,
} from '@fortawesome/free-solid-svg-icons'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'

const rangeOptions: Array<{ value: ReportRange; label: string }> = [
  { value: 'last_24_hours', label: 'Last 24 hours' },
  { value: 'last_7_days', label: 'Last 7 days' },
  { value: 'last_30_days', label: 'Last 30 days' },
]

const reportIcons = {
  patient_monitoring_summary: faHospitalUser,
  vital_signs_history: faHeartbeat,
  alerts_report: faBell,
  operational_monitoring_summary: faFileMedical,
}

function reportError(error: unknown) {
  const code =
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    typeof error.code === 'string'
      ? error.code
      : error instanceof Error
        ? error.message
        : ''
  if (code.includes('permission-denied') || code.includes('unauthenticated')) {
    return 'Your account is not authorized to access this report.'
  }
  if (code.includes('invalid-argument')) {
    return 'Review the selected report filters and try again.'
  }
  return 'The report service is unavailable. Retry the request.'
}

function catalogError(error: unknown) {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String(error.code)
      : ''
  if (code.includes('permission-denied') || code.includes('unauthenticated')) {
    return 'Your account cannot load the authorized report catalog.'
  }
  return 'Unable to load the report catalog. Confirm the local service is available and retry.'
}

function initialFilters(type: ReportType): ReportFilters {
  return {
    range: 'last_24_hours',
    ...(type === 'vital_signs_history'
      ? { source: 'all' as const, readingStatus: 'all' as const }
      : {}),
    ...(type === 'alerts_report'
      ? { severity: 'all' as const, status: 'all' as const }
      : {}),
  }
}

export function ReportsPage() {
  const { notify } = useToast()
  const [catalog, setCatalog] = useState<ReportCatalogEntry[]>([])
  const [patients, setPatients] = useState<PatientRecord[]>([])
  const [selectedType, setSelectedType] = useState<ReportType | null>(null)
  const [filters, setFilters] = useState<ReportFilters>(() =>
    initialFilters('patient_monitoring_summary'),
  )
  const [preview, setPreview] = useState<ReportPreview | null>(null)
  const [loadingCatalog, setLoadingCatalog] = useState(true)
  const [previewing, setPreviewing] = useState(false)
  const [generating, setGenerating] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [downloadStatus, setDownloadStatus] = useState<string | null>(null)

  const loadCatalog = useCallback(async () => {
    setLoadingCatalog(true)
    setError(null)
    try {
      const [catalogResponse, patientResponse] = await Promise.all([
        getReportCatalog(),
        listManagedPatients({
          search: '',
          status: 'all',
          ward: '',
          page: 1,
          pageSize: 50,
        }),
      ])
      setCatalog(catalogResponse.reports)
      setPatients(patientResponse.patients)
      const first = catalogResponse.reports[0]
      if (first) {
        setSelectedType(first.type)
        setFilters(initialFilters(first.type))
      }
    } catch (loadError) {
      setError(catalogError(loadError))
    } finally {
      setLoadingCatalog(false)
    }
  }, [])

  useEffect(() => {
    void loadCatalog()
  }, [loadCatalog])

  const selectedReport = useMemo(
    () => catalog.find((entry) => entry.type === selectedType) ?? null,
    [catalog, selectedType],
  )

  function selectReport(type: ReportType) {
    setSelectedType(type)
    setFilters(initialFilters(type))
    setPreview(null)
    setError(null)
    setDownloadStatus(null)
  }

  function request(): ReportRequest | null {
    if (!selectedType) return null
    const needsPatient =
      selectedType === 'patient_monitoring_summary' ||
      selectedType === 'vital_signs_history'
    if (needsPatient && !filters.patientId) {
      setError('Select a synthetic patient before requesting this report.')
      return null
    }
    const safeFilters: ReportFilters = { range: filters.range }
    if (filters.patientId) safeFilters.patientId = filters.patientId
    if (selectedType === 'vital_signs_history') {
      safeFilters.source = filters.source ?? 'all'
      safeFilters.readingStatus = filters.readingStatus ?? 'all'
    }
    if (selectedType === 'alerts_report') {
      safeFilters.severity = filters.severity ?? 'all'
      safeFilters.status = filters.status ?? 'all'
    }
    return { reportType: selectedType, filters: safeFilters }
  }

  async function handlePreview() {
    const value = request()
    if (!value) return
    setPreviewing(true)
    setError(null)
    setDownloadStatus(null)
    try {
      setPreview(await previewReport(value))
    } catch (previewError) {
      setError(reportError(previewError))
    } finally {
      setPreviewing(false)
    }
  }

  async function handleGenerate() {
    if (generating) return
    const value = request()
    if (!value) return
    setGenerating(true)
    setError(null)
    setDownloadStatus('Generating the server PDF...')
    try {
      const response = await generatePdfReport(value)
      downloadPdf(response)
      setDownloadStatus(
        `Downloaded ${response.filename} (${Math.ceil(response.byteLength / 1024)} KB).`,
      )
      notify({
        kind: 'success',
        title: 'PDF downloaded',
        message: `${response.filename} is ready for review.`,
      })
    } catch (generationError) {
      setDownloadStatus(null)
      setError(reportError(generationError))
      notify({
        kind: 'error',
        title: 'Unable to generate PDF',
        message: 'Review the selected filters and retry.',
      })
    } finally {
      setGenerating(false)
    }
  }

  return (
    <section
      className="page-panel wide-panel reports-page"
      aria-labelledby="reports-title"
    >
      <div className="section-heading reports-heading">
        <div>
          <p className="eyebrow">Synthetic reporting</p>
          <h1 id="reports-title">Reports</h1>
          <p>
            Preview bounded demonstration data and explicitly generate a
            server-created PDF. Reports are not for clinical use.
          </p>
        </div>
        <span className="synthetic-badge">Synthetic data only</span>
      </div>

      {error ? (
        <div className="error-summary" role="alert">
          {error}
        </div>
      ) : null}
      {loadingCatalog ? (
        <p className="table-state">Loading authorized report catalog...</p>
      ) : catalog.length === 0 ? (
        <div className="table-state">
          <p>No reports are available for this account.</p>
          <button
            className="secondary-button"
            onClick={() => void loadCatalog()}
          >
            Retry catalog
          </button>
        </div>
      ) : (
        <>
          <section aria-labelledby="catalog-title">
            <h2 id="catalog-title">Report catalog</h2>
            <div className="report-catalog-grid">
              {catalog.map((entry) => (
                <article
                  className={
                    entry.type === selectedType
                      ? 'report-card selected'
                      : 'report-card'
                  }
                  key={entry.type}
                >
                  <span className="report-card-icon" aria-hidden="true">
                    <FontAwesomeIcon icon={reportIcons[entry.type]} />
                  </span>
                  <span className="synthetic-badge">Synthetic</span>
                  <h3>{entry.title}</h3>
                  <p>{entry.purpose}</p>
                  <p>
                    <strong>Roles:</strong> {entry.allowedRoles.join(', ')}
                  </p>
                  <p>
                    <strong>Required:</strong>{' '}
                    {entry.requiredFilters.join(', ')}
                  </p>
                  <button
                    className="secondary-button"
                    onClick={() => selectReport(entry.type)}
                    aria-pressed={entry.type === selectedType}
                  >
                    Select {entry.title}
                  </button>
                </article>
              ))}
            </div>
          </section>

          {selectedReport ? (
            <section
              className="report-workspace"
              aria-labelledby="filters-title"
            >
              <h2 id="filters-title">{selectedReport.title} filters</h2>
              <fieldset className="report-filters">
                <legend>Server-validated report filters</legend>
                {(selectedType === 'patient_monitoring_summary' ||
                  selectedType === 'vital_signs_history' ||
                  selectedType === 'alerts_report') && (
                  <label>
                    Synthetic patient
                    <select
                      value={filters.patientId ?? ''}
                      onChange={(event) =>
                        setFilters((current) => ({
                          ...current,
                          patientId: event.target.value || undefined,
                        }))
                      }
                      required={selectedType !== 'alerts_report'}
                    >
                      <option value="">
                        {selectedType === 'alerts_report'
                          ? 'All synthetic patients'
                          : 'Select a synthetic patient'}
                      </option>
                      {patients.map((patient) => (
                        <option key={patient.id} value={patient.id}>
                          {patient.syntheticPatientCode} - {patient.displayName}
                        </option>
                      ))}
                    </select>
                  </label>
                )}
                <label>
                  Date range
                  <select
                    value={filters.range}
                    onChange={(event) =>
                      setFilters((current) => ({
                        ...current,
                        range: event.target.value as ReportRange,
                      }))
                    }
                  >
                    {rangeOptions.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                </label>
                {selectedType === 'vital_signs_history' ? (
                  <>
                    <label>
                      Vital source
                      <select
                        value={filters.source ?? 'all'}
                        onChange={(event) =>
                          setFilters((current) => ({
                            ...current,
                            source: event.target
                              .value as ReportFilters['source'],
                          }))
                        }
                      >
                        <option value="all">All sources</option>
                        <option value="manual">Manual</option>
                        <option value="simulation">Simulation</option>
                      </select>
                    </label>
                    <label>
                      Reading status
                      <select
                        value={filters.readingStatus ?? 'all'}
                        onChange={(event) =>
                          setFilters((current) => ({
                            ...current,
                            readingStatus: event.target
                              .value as ReportFilters['readingStatus'],
                          }))
                        }
                      >
                        <option value="all">All statuses</option>
                        <option value="valid">Valid</option>
                        <option value="voided">Voided</option>
                      </select>
                    </label>
                  </>
                ) : null}
                {selectedType === 'alerts_report' ? (
                  <>
                    <label>
                      Alert severity
                      <select
                        value={filters.severity ?? 'all'}
                        onChange={(event) =>
                          setFilters((current) => ({
                            ...current,
                            severity: event.target
                              .value as ReportFilters['severity'],
                          }))
                        }
                      >
                        <option value="all">All severities</option>
                        <option value="low">Low</option>
                        <option value="medium">Medium</option>
                        <option value="high">High</option>
                        <option value="critical">Critical</option>
                      </select>
                    </label>
                    <label>
                      Alert status
                      <select
                        value={filters.status ?? 'all'}
                        onChange={(event) =>
                          setFilters((current) => ({
                            ...current,
                            status: event.target
                              .value as ReportFilters['status'],
                          }))
                        }
                      >
                        <option value="all">All statuses</option>
                        <option value="new">New</option>
                        <option value="acknowledged">Acknowledged</option>
                        <option value="resolved">Resolved</option>
                      </select>
                    </label>
                  </>
                ) : null}
              </fieldset>
              <div className="actions">
                <button
                  className="secondary-button"
                  onClick={() => void handlePreview()}
                  disabled={previewing || generating}
                >
                  {previewing ? 'Loading preview...' : 'Preview report'}
                </button>
                <button
                  className="primary-button"
                  onClick={() => void handleGenerate()}
                  disabled={generating || previewing}
                >
                  {generating ? 'Generating PDF...' : 'Generate PDF'}
                </button>
              </div>
              <p className="generation-status" role="status" aria-live="polite">
                {downloadStatus}
              </p>
            </section>
          ) : null}

          {preview ? (
            <section className="report-preview" aria-labelledby="preview-title">
              <div className="section-heading">
                <div>
                  <p className="eyebrow">Bounded preview</p>
                  <h2 id="preview-title">{preview.title}</h2>
                </div>
                <small>Generated {preview.generatedAt}</small>
              </div>
              {preview.truncation.truncated ? (
                <div className="truncation-warning" role="status">
                  Results were truncated at the documented safety limits:{' '}
                  {Object.entries(preview.truncation.appliedLimits)
                    .map(([name, limit]) => `${name} ${limit}`)
                    .join(', ')}
                  .
                </div>
              ) : null}
              <dl className="status-grid">
                {preview.summary.map((item) => (
                  <div className="status-card" key={item.label}>
                    <dt>{item.label}</dt>
                    <dd>{item.value}</dd>
                  </div>
                ))}
              </dl>
              {preview.sections.map((section) => (
                <section className="preview-section" key={section.title}>
                  <h3>{section.title}</h3>
                  {section.rows.length === 0 ? (
                    <p className="table-state">{section.emptyMessage}</p>
                  ) : (
                    <div className="table-wrap" tabIndex={0}>
                      <table className="data-table">
                        <caption className="sr-only">{section.title}</caption>
                        <thead>
                          <tr>
                            {section.columns.map((column) => (
                              <th scope="col" key={column.key}>
                                {column.label}
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {section.rows.map((row, index) => (
                            <tr key={`${section.title}-${index}`}>
                              {section.columns.map((column) => (
                                <td key={column.key}>
                                  {row[column.key] ?? '-'}
                                </td>
                              ))}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </section>
              ))}
              <div className="notice" role="note">
                {preview.disclaimers.join(' ')}
              </div>
            </section>
          ) : null}
        </>
      )}
    </section>
  )
}
