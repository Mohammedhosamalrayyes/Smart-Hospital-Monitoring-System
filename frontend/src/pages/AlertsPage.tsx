import { useCallback, useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { normalizeServiceError } from '../services/serviceErrors'
import { useAuth } from '../auth/useAuth'
import {
  acknowledgeAlert,
  listAlerts,
  resolveAlert,
  type AlertFilters,
  type AlertRecord,
} from '../services/alerts'

const pageSize = 10
const format = (value: unknown) => {
  const milliseconds = (value as { toMillis?: () => number })?.toMillis?.()
  return milliseconds
    ? new Date(milliseconds).toLocaleString()
    : 'Pending server timestamp'
}

export function AlertsPage() {
  const auth = useAuth()
  const [searchParams] = useSearchParams()
  const role = auth.user?.role ?? 'nurse'
  const [filters, setFilters] = useState<AlertFilters>({
    patientId: searchParams.get('patientId') ?? undefined,
    status: 'all',
    severity: 'all',
    page: 1,
    pageSize,
  })
  const [alerts, setAlerts] = useState<AlertRecord[]>([])
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [resolving, setResolving] = useState<AlertRecord | null>(null)
  const [note, setNote] = useState('')
  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const result = await listAlerts(filters)
      setAlerts(result.alerts)
      setTotal(result.total)
    } catch (caught) {
      setError(normalizeServiceError(caught, 'Unable to load alerts.'))
    } finally {
      setLoading(false)
    }
  }, [filters])
  useEffect(() => {
    void load()
  }, [load])
  async function acknowledge(id: string) {
    try {
      await acknowledgeAlert(id)
      void load()
    } catch (caught) {
      setError(
        normalizeServiceError(caught, 'Unable to acknowledge this alert.'),
      )
    }
  }
  async function resolve() {
    if (!resolving) return
    try {
      await resolveAlert(resolving.id, note)
      setResolving(null)
      setNote('')
      void load()
    } catch (caught) {
      setError(normalizeServiceError(caught, 'Unable to resolve this alert.'))
    }
  }
  const counts = {
    new: alerts.filter((alert) => alert.status === 'new').length,
    acknowledged: alerts.filter((alert) => alert.status === 'acknowledged')
      .length,
    resolved: alerts.filter((alert) => alert.status === 'resolved').length,
  }
  return (
    <section
      className="page-panel wide-panel alerts-page"
      aria-labelledby="page-title"
    >
      <div className="section-heading">
        <div>
          <p className="eyebrow">Synthetic demonstration alerts</p>
          <h1 id="page-title">Alerts</h1>
          <p>
            Demonstration thresholds only. This interface is not medical advice,
            a diagnosis, or approved for real clinical decision-making.
          </p>
        </div>
      </div>
      {error ? (
        <div className="error-summary" role="alert">
          {error}
        </div>
      ) : null}
      <div className="status-grid" aria-label="Alert counts">
        <div className="status-card">
          <dt>New</dt>
          <dd>{counts.new}</dd>
        </div>
        <div className="status-card">
          <dt>Acknowledged</dt>
          <dd>{counts.acknowledged}</dd>
        </div>
        <div className="status-card">
          <dt>Resolved</dt>
          <dd>{counts.resolved}</dd>
        </div>
      </div>
      <div className="filters-bar" aria-label="Alert filters">
        <label>
          Status
          <select
            value={filters.status}
            onChange={(event) =>
              setFilters((current) => ({
                ...current,
                status: event.target.value as AlertFilters['status'],
                page: 1,
              }))
            }
          >
            <option value="all">All statuses</option>
            <option value="new">New</option>
            <option value="acknowledged">Acknowledged</option>
            <option value="resolved">Resolved</option>
          </select>
        </label>
        <label>
          Severity
          <select
            value={filters.severity}
            onChange={(event) =>
              setFilters((current) => ({
                ...current,
                severity: event.target.value as AlertFilters['severity'],
                page: 1,
              }))
            }
          >
            <option value="all">All severities</option>
            <option value="critical">Critical</option>
            <option value="high">High</option>
            <option value="medium">Medium</option>
            <option value="low">Low</option>
          </select>
        </label>
        <label>
          Rule code
          <input
            value={filters.ruleCode ?? ''}
            onChange={(event) =>
              setFilters((current) => ({
                ...current,
                ruleCode: event.target.value || undefined,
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
      {loading ? <p className="table-state">Loading alerts...</p> : null}
      {!loading && alerts.length === 0 ? (
        <p className="table-state">
          No synthetic demonstration alerts match the current filters.
        </p>
      ) : null}
      {!loading && alerts.length > 0 ? (
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Created</th>
                <th>Patient</th>
                <th>Rule</th>
                <th>Severity</th>
                <th>Observed</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {alerts.map((alert) => (
                <tr key={alert.id}>
                  <td>{format(alert.createdAt)}</td>
                  <td>
                    <Link to={`/patients/${alert.patientId}`}>
                      {alert.patientNumber}
                    </Link>
                  </td>
                  <td>{alert.ruleCode}</td>
                  <td>
                    <span
                      className={`severity-badge severity-${alert.severity}`}
                    >
                      {alert.severity}
                    </span>
                  </td>
                  <td>
                    {alert.observedValue} {alert.unit}
                  </td>
                  <td>
                    <span
                      className={`lifecycle-badge lifecycle-${alert.status}`}
                    >
                      {alert.status}
                    </span>
                  </td>
                  <td className="row-actions">
                    {alert.status === 'new' ? (
                      <button
                        type="button"
                        onClick={() => void acknowledge(alert.id)}
                      >
                        Acknowledge
                      </button>
                    ) : null}
                    {(role === 'admin' || role === 'doctor') &&
                    alert.status !== 'resolved' ? (
                      <button type="button" onClick={() => setResolving(alert)}>
                        Resolve
                      </button>
                    ) : null}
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
      {resolving ? (
        <div className="dialog-backdrop" role="presentation">
          <section
            className="dialog-panel"
            role="dialog"
            aria-modal="true"
            aria-labelledby="resolve-alert-title"
          >
            <h2 id="resolve-alert-title">Resolve Demonstration Alert</h2>
            <label htmlFor="resolution-note">
              Safe resolution note (optional)
              <textarea
                id="resolution-note"
                maxLength={240}
                value={note}
                onChange={(event) => setNote(event.target.value)}
              />
            </label>
            <div className="dialog-actions">
              <button
                className="secondary-button"
                type="button"
                onClick={() => setResolving(null)}
              >
                Cancel
              </button>
              <button
                className="primary-button"
                type="button"
                onClick={() => void resolve()}
              >
                Resolve
              </button>
            </div>
          </section>
        </div>
      ) : null}
    </section>
  )
}
