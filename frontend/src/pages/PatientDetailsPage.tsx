import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { normalizeServiceError } from '../services/serviceErrors'
import { getManagedPatient, type PatientRecord } from '../services/patients'
import { getLatestVitalSigns, type VitalSummary } from '../services/vitals'

export function PatientDetailsPage() {
  const { patientId = '' } = useParams()
  const [patient, setPatient] = useState<PatientRecord | null>(null)
  const [summary, setSummary] = useState<VitalSummary | null>(null)
  const [error, setError] = useState<string | null>(null)
  useEffect(() => {
    void getManagedPatient(patientId)
      .then(setPatient)
      .catch((caught) =>
        setError(
          normalizeServiceError(caught, 'Unable to load patient details.'),
        ),
      )
    void getLatestVitalSigns(patientId)
      .then(setSummary)
      .catch(() => setSummary(null))
  }, [patientId])
  return (
    <section
      className="page-panel patient-details-page"
      aria-labelledby="page-title"
    >
      <header className="patient-context-header">
        <div className="patient-context-avatar" aria-hidden="true">
          {patient?.displayName.slice(0, 1).toUpperCase() ?? 'S'}
        </div>
        <div>
          <p className="eyebrow">Synthetic patient context</p>
          <h1 id="page-title">{patient?.displayName ?? 'Patient Details'}</h1>
          <p>
            {patient?.syntheticPatientCode ?? 'Loading secure synthetic record'}
          </p>
        </div>
        <span className="synthetic-badge">Synthetic data only</span>
      </header>
      {error ? (
        <div className="error-summary" role="alert">
          {error}
        </div>
      ) : null}
      {!error && !patient ? <p>Loading patient...</p> : null}
      {patient ? (
        <div className="details-list patient-context-grid">
          <div>
            <strong>Code</strong>
            <span>{patient.syntheticPatientCode}</span>
          </div>
          <div>
            <strong>Age band</strong>
            <span>{patient.ageBand}</span>
          </div>
          <div>
            <strong>Location</strong>
            <span>
              {patient.ward} / {patient.bedNumber}
            </span>
          </div>
          <div>
            <strong>Status</strong>
            <span>{patient.status}</span>
          </div>
          <div>
            <strong>Synthetic summary</strong>
            <span>{patient.diagnosisSummary}</span>
          </div>
        </div>
      ) : null}
      <section
        className="vital-detail-section"
        aria-labelledby="patient-vitals-title"
      >
        <h2 id="patient-vitals-title">Vital Signs</h2>
        {summary ? (
          <p>
            Latest valid manual reading: {summary.heartRateBpm} bpm,{' '}
            {summary.temperatureC} C, {summary.oxygenSaturationPct}% oxygen,{' '}
            {summary.systolicBloodPressureMmHg}/
            {summary.diastolicBloodPressureMmHg} mmHg.
          </p>
        ) : (
          <p>No valid synthetic vital-sign reading is available.</p>
        )}
        <Link
          className="button-link"
          to={`/vital-signs?patientId=${patientId}`}
        >
          View vital-sign history
        </Link>
        <Link
          className="button-link vital-back-link"
          to={`/alerts?patientId=${patientId}`}
        >
          View synthetic demonstration alerts
        </Link>
      </section>
      <Link className="button-link" to="/patients">
        Return to patients
      </Link>
    </section>
  )
}
