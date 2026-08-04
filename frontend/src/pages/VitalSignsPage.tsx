import { useCallback, useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { normalizeServiceError } from '../services/serviceErrors'
import { useAuth } from '../auth/useAuth'
import { listManagedPatients, type PatientRecord } from '../services/patients'
import {
  getLatestVitalSigns,
  listPatientVitalSigns,
  recordVitalSigns,
  voidVitalSignReading,
  type VitalInput,
  type VitalListFilters,
  type VitalReading,
  type VitalSummary,
} from '../services/vitals'

const pageSize = 10
const blankReading: VitalInput = {
  patientId: '',
  heartRateBpm: 72,
  temperatureC: 36.8,
  oxygenSaturationPct: 98,
  systolicBloodPressureMmHg: 120,
  diastolicBloodPressureMmHg: 80,
  note: '',
}

function canRecord(role: string) {
  return role === 'admin' || role === 'nurse'
}

function formatTimestamp(value: unknown) {
  const milliseconds = (value as { toMillis?: () => number })?.toMillis?.()
  return milliseconds
    ? new Date(milliseconds).toLocaleString()
    : 'Pending server timestamp'
}

function ReadingDialog({
  patients,
  selectedPatientId,
  onClose,
  onSaved,
}: {
  patients: PatientRecord[]
  selectedPatientId: string
  onClose: () => void
  onSaved: () => void
}) {
  const [form, setForm] = useState<VitalInput>({
    ...blankReading,
    patientId: selectedPatientId,
  })
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  function change<K extends keyof VitalInput>(key: K, value: VitalInput[K]) {
    setForm((current) => ({ ...current, [key]: value }))
  }

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)
    setBusy(true)
    try {
      await recordVitalSigns({ ...form, note: form.note?.trim() || undefined })
      onSaved()
      onClose()
    } catch (caught) {
      setError(normalizeServiceError(caught, 'Unable to record vital signs.'))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="dialog-backdrop" role="presentation">
      <section
        className="dialog-panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby="record-reading-title"
      >
        <h2 id="record-reading-title">Record Manual Vital Signs</h2>
        {error ? (
          <div className="error-summary" role="alert">
            {error}
          </div>
        ) : null}
        <form className="form-grid" onSubmit={(event) => void submit(event)}>
          <label htmlFor="vital-patient">
            Patient
            <select
              id="vital-patient"
              value={form.patientId}
              onChange={(event) => change('patientId', event.target.value)}
              required
            >
              <option value="">Select synthetic patient</option>
              {patients.map((patient) => (
                <option key={patient.id} value={patient.id}>
                  {patient.syntheticPatientCode} - {patient.displayName}
                </option>
              ))}
            </select>
          </label>
          <label htmlFor="heart-rate">
            Heart rate (bpm)
            <input
              id="heart-rate"
              type="number"
              min="20"
              max="220"
              value={form.heartRateBpm}
              onChange={(event) =>
                change('heartRateBpm', Number(event.target.value))
              }
              required
            />
          </label>
          <label htmlFor="temperature">
            Temperature (C)
            <input
              id="temperature"
              type="number"
              min="30"
              max="45"
              step="0.1"
              value={form.temperatureC}
              onChange={(event) =>
                change('temperatureC', Number(event.target.value))
              }
              required
            />
          </label>
          <label htmlFor="oxygen">
            Oxygen saturation (%)
            <input
              id="oxygen"
              type="number"
              min="0"
              max="100"
              value={form.oxygenSaturationPct}
              onChange={(event) =>
                change('oxygenSaturationPct', Number(event.target.value))
              }
              required
            />
          </label>
          <label htmlFor="systolic">
            Systolic pressure (mmHg)
            <input
              id="systolic"
              type="number"
              min="40"
              max="260"
              value={form.systolicBloodPressureMmHg}
              onChange={(event) =>
                change('systolicBloodPressureMmHg', Number(event.target.value))
              }
              required
            />
          </label>
          <label htmlFor="diastolic">
            Diastolic pressure (mmHg)
            <input
              id="diastolic"
              type="number"
              min="20"
              max="180"
              value={form.diastolicBloodPressureMmHg}
              onChange={(event) =>
                change('diastolicBloodPressureMmHg', Number(event.target.value))
              }
              required
            />
          </label>
          <label htmlFor="vital-note">
            Safe note (optional)
            <textarea
              id="vital-note"
              maxLength={240}
              value={form.note}
              onChange={(event) => change('note', event.target.value)}
            />
          </label>
          <div className="dialog-actions">
            <button
              className="secondary-button"
              type="button"
              onClick={onClose}
            >
              Cancel
            </button>
            <button className="primary-button" type="submit" disabled={busy}>
              Record reading
            </button>
          </div>
        </form>
      </section>
    </div>
  )
}

export function VitalSignsPage() {
  const auth = useAuth()
  const [params, setParams] = useSearchParams()
  const selectedPatientId = params.get('patientId') ?? ''
  const [patients, setPatients] = useState<PatientRecord[]>([])
  const [summary, setSummary] = useState<VitalSummary | null>(null)
  const [readings, setReadings] = useState<VitalReading[]>([])
  const [total, setTotal] = useState(0)
  const [filters, setFilters] = useState<Omit<VitalListFilters, 'patientId'>>({
    status: 'valid',
    page: 1,
    pageSize,
  })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [recording, setRecording] = useState(false)
  const [voiding, setVoiding] = useState<VitalReading | null>(null)
  const [voidReason, setVoidReason] = useState('')

  const load = useCallback(async () => {
    if (!selectedPatientId) {
      setSummary(null)
      setReadings([])
      setTotal(0)
      return
    }
    setLoading(true)
    setError(null)
    try {
      const [latest, history] = await Promise.all([
        getLatestVitalSigns(selectedPatientId),
        listPatientVitalSigns({ patientId: selectedPatientId, ...filters }),
      ])
      setSummary(latest)
      setReadings(history.readings)
      setTotal(history.total)
    } catch (caught) {
      setError(normalizeServiceError(caught, 'Unable to load vital signs.'))
    } finally {
      setLoading(false)
    }
  }, [filters, selectedPatientId])

  useEffect(() => {
    void listManagedPatients({
      search: '',
      status: 'all',
      ward: '',
      page: 1,
      pageSize: 50,
    })
      .then((result) => setPatients(result.patients))
      .catch(() => setPatients([]))
  }, [])
  useEffect(() => {
    void load()
  }, [load])

  const role = auth.user?.role ?? 'doctor'
  const selectedPatient = patients.find(
    (patient) => patient.id === selectedPatientId,
  )
  function selectPatient(patientId: string) {
    setFilters((current) => ({ ...current, page: 1 }))
    setParams(patientId ? { patientId } : {})
  }
  async function confirmVoid() {
    if (!voiding) return
    try {
      await voidVitalSignReading(voiding.id, voidReason)
      setVoiding(null)
      setVoidReason('')
      void load()
    } catch (caught) {
      setError(normalizeServiceError(caught, 'Unable to void this reading.'))
    }
  }

  return (
    <section
      className="page-panel wide-panel vitals-page"
      aria-labelledby="page-title"
    >
      <div className="section-heading">
        <div>
          <p className="eyebrow">Synthetic monitoring</p>
          <h1 id="page-title">Vital Signs</h1>
          <p>
            Manual synthetic readings only. Values are displayed without
            diagnosis or treatment guidance.
          </p>
        </div>
        {canRecord(role) ? (
          <button
            className="primary-button"
            type="button"
            onClick={() => setRecording(true)}
          >
            Record Reading
          </button>
        ) : null}
      </div>
      {error ? (
        <div className="error-summary" role="alert">
          {error}
        </div>
      ) : null}
      <div className="filters-bar" aria-label="Vital signs filters">
        <label>
          Patient
          <select
            value={selectedPatientId}
            onChange={(event) => selectPatient(event.target.value)}
          >
            <option value="">Select patient</option>
            {patients.map((patient) => (
              <option key={patient.id} value={patient.id}>
                {patient.syntheticPatientCode} - {patient.displayName}
              </option>
            ))}
          </select>
        </label>
        <label>
          Status
          <select
            value={filters.status}
            onChange={(event) =>
              setFilters((current) => ({
                ...current,
                status: event.target.value as VitalListFilters['status'],
                page: 1,
              }))
            }
          >
            <option value="valid">Valid</option>
            <option value="voided">Voided</option>
            <option value="all">All</option>
          </select>
        </label>
        <label>
          From
          <input
            type="date"
            value={filters.from ?? ''}
            onChange={(event) =>
              setFilters((current) => ({
                ...current,
                from: event.target.value || undefined,
                page: 1,
              }))
            }
          />
        </label>
        <label>
          To
          <input
            type="date"
            value={filters.to ?? ''}
            onChange={(event) =>
              setFilters((current) => ({
                ...current,
                to: event.target.value || undefined,
                page: 1,
              }))
            }
          />
        </label>
        <button
          className="secondary-button"
          type="button"
          onClick={() => void load()}
        >
          Retry
        </button>
      </div>
      {!selectedPatientId ? (
        <p className="table-state">
          Select a synthetic patient to view vital-sign history.
        </p>
      ) : null}
      {selectedPatientId && loading ? (
        <p className="table-state">Loading vital signs...</p>
      ) : null}
      {selectedPatientId && !loading && !summary ? (
        <p className="table-state">
          No valid vital-sign reading is available for this synthetic patient.
        </p>
      ) : null}
      {summary ? (
        <>
          <div
            className="status-grid vital-metric-grid"
            aria-label="Latest vital-sign reading"
          >
            <div className="status-card">
              <dt>Heart rate</dt>
              <dd>{summary.heartRateBpm} bpm</dd>
            </div>
            <div className="status-card">
              <dt>Temperature</dt>
              <dd>{summary.temperatureC} C</dd>
            </div>
            <div className="status-card">
              <dt>Oxygen saturation</dt>
              <dd>{summary.oxygenSaturationPct}%</dd>
            </div>
            <div className="status-card">
              <dt>Blood pressure</dt>
              <dd>
                {summary.systolicBloodPressureMmHg}/
                {summary.diastolicBloodPressureMmHg} mmHg
              </dd>
            </div>
          </div>
          <p className="trend-summary" aria-label="Trend summary">
            Latest valid reading for{' '}
            {selectedPatient?.syntheticPatientCode ?? summary.patientNumber},
            recorded {formatTimestamp(summary.recordedAt)}. Historical values
            below provide an accessible trend review.
          </p>
        </>
      ) : null}
      {selectedPatientId && !loading && readings.length > 0 ? (
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Recorded</th>
                <th>Heart rate</th>
                <th>Temperature</th>
                <th>Oxygen</th>
                <th>Blood pressure</th>
                <th>Source</th>
                <th>Role</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {readings.map((reading) => (
                <tr key={reading.id}>
                  <td>{formatTimestamp(reading.recordedAt)}</td>
                  <td>{reading.heartRateBpm} bpm</td>
                  <td>{reading.temperatureC} C</td>
                  <td>{reading.oxygenSaturationPct}%</td>
                  <td>
                    {reading.systolicBloodPressureMmHg}/
                    {reading.diastolicBloodPressureMmHg} mmHg
                  </td>
                  <td>{reading.source}</td>
                  <td>{reading.recordedByRole}</td>
                  <td>{reading.readingStatus}</td>
                  <td>
                    {role === 'admin' && reading.readingStatus === 'valid' ? (
                      <button type="button" onClick={() => setVoiding(reading)}>
                        Void
                      </button>
                    ) : null}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
      {selectedPatientId ? (
        <div className="pagination-row">
          <button
            className="secondary-button"
            type="button"
            disabled={filters.page === 1}
            onClick={() =>
              setFilters((current) => ({ ...current, page: current.page - 1 }))
            }
          >
            Previous
          </button>
          <span>
            Page {filters.page} of {Math.max(1, Math.ceil(total / pageSize))}
          </span>
          <button
            className="secondary-button"
            type="button"
            disabled={filters.page * pageSize >= total}
            onClick={() =>
              setFilters((current) => ({ ...current, page: current.page + 1 }))
            }
          >
            Next
          </button>
        </div>
      ) : null}
      {selectedPatientId ? (
        <Link
          className="button-link vital-back-link"
          to={`/patients/${selectedPatientId}`}
        >
          View patient details
        </Link>
      ) : null}
      {selectedPatientId ? (
        <Link
          className="button-link vital-back-link"
          to={`/alerts?patientId=${selectedPatientId}`}
        >
          View related demonstration alerts
        </Link>
      ) : null}
      {recording ? (
        <ReadingDialog
          patients={patients}
          selectedPatientId={selectedPatientId}
          onClose={() => setRecording(false)}
          onSaved={() => void load()}
        />
      ) : null}
      {voiding ? (
        <div className="dialog-backdrop" role="presentation">
          <section
            className="dialog-panel"
            role="dialog"
            aria-modal="true"
            aria-labelledby="void-reading-title"
          >
            <h2 id="void-reading-title">Void Vital-Sign Reading</h2>
            <p>
              This preserves the immutable synthetic reading and removes it from
              the current summary.
            </p>
            <label htmlFor="void-reason">
              Safe void reason
              <input
                id="void-reason"
                maxLength={240}
                value={voidReason}
                onChange={(event) => setVoidReason(event.target.value)}
              />
            </label>
            <div className="dialog-actions">
              <button
                className="secondary-button"
                type="button"
                onClick={() => setVoiding(null)}
              >
                Cancel
              </button>
              <button
                className="primary-button"
                type="button"
                disabled={!voidReason.trim()}
                onClick={() => void confirmVoid()}
              >
                Void reading
              </button>
            </div>
          </section>
        </div>
      ) : null}
    </section>
  )
}
