import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { normalizeServiceError } from '../services/serviceErrors'
import { useAuth } from '../auth/useAuth'
import {
  archiveManagedPatient,
  createManagedPatient,
  listManagedPatients,
  updateManagedPatient,
  type PatientInput,
  type PatientListFilters,
  type PatientRecord,
  type PatientStatus,
} from '../services/patients'

const pageSize = 8
const blankPatient: PatientInput = {
  syntheticPatientCode: 'SYN-',
  displayName: 'Synthetic ',
  ageBand: 'adult',
  ward: 'General Ward',
  bedNumber: 'A-01',
  status: 'admitted',
  assignedDoctorUid: null,
  assignedNurseUid: null,
  diagnosisSummary: 'Synthetic monitoring scenario.',
}

function canCreate(role: string) {
  return role === 'admin' || role === 'nurse'
}
function canArchive(role: string) {
  return role === 'admin'
}

function PatientDialog({
  patient,
  mode,
  onClose,
  onSaved,
}: {
  patient: PatientRecord | null
  mode: 'create' | 'edit' | 'archive' | null
  onClose: () => void
  onSaved: () => void
}) {
  const auth = useAuth()
  const [form, setForm] = useState<PatientInput>(blankPatient)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    setError(null)
    setBusy(false)
    if (patient) {
      setForm({
        syntheticPatientCode: patient.syntheticPatientCode,
        displayName: patient.displayName,
        ageBand: patient.ageBand,
        ward: patient.ward,
        bedNumber: patient.bedNumber,
        status: patient.status === 'archived' ? 'discharged' : patient.status,
        assignedDoctorUid: patient.assignedDoctorUid,
        assignedNurseUid: patient.assignedNurseUid,
        diagnosisSummary: patient.diagnosisSummary,
      })
    } else setForm(blankPatient)
  }, [patient, mode])

  if (!mode) return null
  const role = auth.user?.role ?? 'doctor'
  const readonlyIntake = mode === 'edit' && role === 'doctor'
  const readonlyClinical = mode === 'edit' && role === 'nurse'

  function change<K extends keyof PatientInput>(
    key: K,
    value: PatientInput[K],
  ) {
    setForm((current) => ({ ...current, [key]: value }))
  }
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)
    setBusy(true)
    try {
      if (mode === 'create') await createManagedPatient(form)
      else if (mode === 'edit' && patient)
        await updateManagedPatient({ id: patient.id, ...form })
      else if (mode === 'archive' && patient)
        await archiveManagedPatient(patient.id)
      onSaved()
      onClose()
    } catch (caught) {
      setError(normalizeServiceError(caught, 'Unable to save patient changes.'))
    } finally {
      setBusy(false)
    }
  }

  if (mode === 'archive')
    return (
      <div className="dialog-backdrop" role="presentation">
        <section
          className="dialog-panel"
          role="dialog"
          aria-modal="true"
          aria-labelledby="patient-dialog-title"
        >
          <h2 id="patient-dialog-title">Archive Patient</h2>
          {error ? (
            <div className="error-summary" role="alert">
              {error}
            </div>
          ) : null}
          <p>
            Archive {patient?.displayName}. This preserves the synthetic record
            for local audit history.
          </p>
          <div className="dialog-actions">
            <button
              type="button"
              className="secondary-button"
              onClick={onClose}
            >
              Cancel
            </button>
            <button
              className="primary-button"
              type="button"
              disabled={busy}
              onClick={() =>
                void submit({
                  preventDefault() {},
                } as React.FormEvent<HTMLFormElement>)
              }
            >
              Confirm archive
            </button>
          </div>
        </section>
      </div>
    )

  return (
    <div className="dialog-backdrop" role="presentation">
      <section
        className="dialog-panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby="patient-dialog-title"
      >
        <h2 id="patient-dialog-title">
          {mode === 'create'
            ? 'Add Synthetic Patient'
            : 'Update Synthetic Patient'}
        </h2>
        {error ? (
          <div className="error-summary" role="alert">
            {error}
          </div>
        ) : null}
        <form className="form-grid" onSubmit={(event) => void submit(event)}>
          <label htmlFor="patient-code">Synthetic code</label>
          <input
            id="patient-code"
            value={form.syntheticPatientCode}
            disabled={readonlyIntake}
            onChange={(event) =>
              change('syntheticPatientCode', event.target.value)
            }
            required
          />
          <label htmlFor="patient-name">Display name</label>
          <input
            id="patient-name"
            value={form.displayName}
            disabled={readonlyIntake}
            onChange={(event) => change('displayName', event.target.value)}
            required
          />
          <label htmlFor="patient-age">Age band</label>
          <select
            id="patient-age"
            value={form.ageBand}
            disabled={readonlyIntake}
            onChange={(event) =>
              change('ageBand', event.target.value as PatientInput['ageBand'])
            }
          >
            <option value="adult">Adult</option>
            <option value="pediatric">Pediatric</option>
            <option value="senior">Senior</option>
          </select>
          <label htmlFor="patient-ward">Ward</label>
          <input
            id="patient-ward"
            value={form.ward}
            disabled={readonlyIntake}
            onChange={(event) => change('ward', event.target.value)}
            required
          />
          <label htmlFor="patient-bed">Bed number</label>
          <input
            id="patient-bed"
            value={form.bedNumber}
            disabled={readonlyIntake}
            onChange={(event) => change('bedNumber', event.target.value)}
            required
          />
          <label htmlFor="patient-status">Status</label>
          <select
            id="patient-status"
            value={form.status}
            onChange={(event) =>
              change(
                'status',
                event.target.value as Exclude<PatientStatus, 'archived'>,
              )
            }
          >
            <option value="admitted">Admitted</option>
            <option value="stable">Stable</option>
            <option value="critical">Critical</option>
            <option value="discharged">Discharged</option>
          </select>
          <label htmlFor="patient-doctor">Assigned doctor UID</label>
          <input
            id="patient-doctor"
            value={form.assignedDoctorUid ?? ''}
            disabled={readonlyIntake}
            onChange={(event) =>
              change('assignedDoctorUid', event.target.value || null)
            }
          />
          <label htmlFor="patient-nurse">Assigned nurse UID</label>
          <input
            id="patient-nurse"
            value={form.assignedNurseUid ?? ''}
            disabled={readonlyIntake}
            onChange={(event) =>
              change('assignedNurseUid', event.target.value || null)
            }
          />
          <label htmlFor="patient-summary">Synthetic summary</label>
          <textarea
            id="patient-summary"
            value={form.diagnosisSummary}
            disabled={readonlyClinical}
            onChange={(event) => change('diagnosisSummary', event.target.value)}
            required
          />
          <div className="dialog-actions">
            <button
              type="button"
              className="secondary-button"
              onClick={onClose}
            >
              Cancel
            </button>
            <button className="primary-button" type="submit" disabled={busy}>
              {mode === 'create' ? 'Create patient' : 'Save patient'}
            </button>
          </div>
        </form>
      </section>
    </div>
  )
}

export function PatientManagementPage() {
  const auth = useAuth()
  const [filters, setFilters] = useState<PatientListFilters>({
    search: '',
    status: 'all',
    ward: '',
    page: 1,
    pageSize,
  })
  const [patients, setPatients] = useState<PatientRecord[]>([])
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [dialog, setDialog] = useState<{
    mode: 'create' | 'edit' | 'archive'
    patient: PatientRecord | null
  } | null>(null)
  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const result = await listManagedPatients(filters)
      setPatients(result.patients)
      setTotal(result.total)
    } catch (caught) {
      setError(normalizeServiceError(caught, 'Unable to load patients.'))
    } finally {
      setLoading(false)
    }
  }, [filters])
  useEffect(() => {
    void load()
  }, [load])
  const role = auth.user?.role ?? 'doctor'
  return (
    <section
      className="page-panel wide-panel patients-page"
      aria-labelledby="page-title"
    >
      <div className="section-heading">
        <div>
          <p className="eyebrow">Synthetic registry</p>
          <h1 id="page-title">Patients</h1>
          <p>
            Local synthetic patient records for approved training workflows.
          </p>
        </div>
        {canCreate(role) ? (
          <button
            className="primary-button"
            type="button"
            onClick={() => setDialog({ mode: 'create', patient: null })}
          >
            Add Patient
          </button>
        ) : null}
      </div>
      {error ? (
        <div className="error-summary" role="alert">
          {error}
        </div>
      ) : null}
      <div className="filters-bar" aria-label="Patient filters">
        <label>
          Search
          <input
            type="search"
            value={filters.search}
            placeholder="Code or name"
            onChange={(event) =>
              setFilters((current) => ({
                ...current,
                search: event.target.value,
                page: 1,
              }))
            }
          />
        </label>
        <label>
          Status
          <select
            value={filters.status}
            onChange={(event) =>
              setFilters((current) => ({
                ...current,
                status: event.target.value as PatientListFilters['status'],
                page: 1,
              }))
            }
          >
            <option value="all">All statuses</option>
            <option value="admitted">Admitted</option>
            <option value="stable">Stable</option>
            <option value="critical">Critical</option>
            <option value="discharged">Discharged</option>
            <option value="archived">Archived</option>
          </select>
        </label>
        <label>
          Ward
          <input
            value={filters.ward}
            onChange={(event) =>
              setFilters((current) => ({
                ...current,
                ward: event.target.value,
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
      {loading ? <p className="table-state">Loading patients...</p> : null}
      {!loading && patients.length === 0 ? (
        <p className="table-state">
          No synthetic patients match the current filters.
        </p>
      ) : null}
      {!loading && patients.length > 0 ? (
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Code</th>
                <th>Patient</th>
                <th>Location</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {patients.map((patient) => (
                <tr key={patient.id}>
                  <td>{patient.syntheticPatientCode}</td>
                  <td>{patient.displayName}</td>
                  <td>
                    {patient.ward} / {patient.bedNumber}
                  </td>
                  <td>
                    <span className={`status-pill ${patient.status}`}>
                      {patient.status}
                    </span>
                  </td>
                  <td>
                    <div className="row-actions">
                      <Link to={`/patients/${patient.id}`}>View</Link>
                      <button
                        type="button"
                        onClick={() => setDialog({ mode: 'edit', patient })}
                      >
                        Edit
                      </button>
                      {canArchive(role) && patient.status !== 'archived' ? (
                        <button
                          type="button"
                          onClick={() =>
                            setDialog({ mode: 'archive', patient })
                          }
                        >
                          Archive
                        </button>
                      ) : null}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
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
      <PatientDialog
        mode={dialog?.mode ?? null}
        patient={dialog?.patient ?? null}
        onClose={() => setDialog(null)}
        onSaved={() => void load()}
      />
    </section>
  )
}
