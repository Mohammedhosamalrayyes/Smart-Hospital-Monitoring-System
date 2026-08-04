import {
  faArrowRotateRight,
  faBell,
  faBolt,
  faCircleCheck,
  faHeartPulse,
  faHospitalUser,
  faWandMagicSparkles,
} from '@fortawesome/free-solid-svg-icons'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { useCallback, useEffect, useState } from 'react'
import { useAuth } from '../auth/useAuth'
import {
  getDashboardOverview,
  type DashboardOverview,
  type DashboardRange,
} from '../services/dashboard'
import { normalizeServiceError } from '../services/serviceErrors'

export function DashboardPage() {
  const auth = useAuth()
  const [range, setRange] = useState<DashboardRange>('24h')
  const [data, setData] = useState<DashboardOverview | null>(null)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    try {
      setError(null)
      setData(await getDashboardOverview(range))
    } catch (caught) {
      setError(normalizeServiceError(caught, 'Unable to load dashboard data.'))
    }
  }, [range])

  useEffect(() => {
    void load()
  }, [load])

  const roleLabel = auth.user?.role ?? 'staff'

  return (
    <section className="dashboard-page" aria-labelledby="dashboard-title">
      <header className="dashboard-hero">
        <div>
          <p className="eyebrow">Live synthetic monitoring</p>
          <h2 id="dashboard-title">
            Good day, {auth.user?.displayName ?? 'clinical team'}.
          </h2>
          <p>
            Your {roleLabel} workspace is showing bounded synthetic operational
            signals. It is not a clinical decision-support system.
          </p>
          <div className="hero-meta" aria-label="Dashboard context">
            <span className="synthetic-badge">Synthetic demonstration</span>
            <span className="hero-status">
              <FontAwesomeIcon icon={faCircleCheck} aria-hidden="true" />
              Emulator workspace available
            </span>
          </div>
        </div>
        <div className="dashboard-controls">
          <label>
            <span>Monitoring range</span>
            <select
              value={range}
              onChange={(event) =>
                setRange(event.target.value as DashboardRange)
              }
            >
              <option value="24h">Last 24 hours</option>
              <option value="7d">Last 7 days</option>
              <option value="30d">Last 30 days</option>
            </select>
          </label>
          <button
            className="secondary-button refresh-button"
            onClick={() => void load()}
          >
            <FontAwesomeIcon icon={faArrowRotateRight} aria-hidden="true" />
            Refresh
          </button>
        </div>
      </header>

      {error ? (
        <div className="error-summary dashboard-error" role="alert">
          <div>
            <strong>Dashboard data is unavailable.</strong>
            <span>{error}</span>
          </div>
          <button className="secondary-button" onClick={() => void load()}>
            Retry
          </button>
        </div>
      ) : null}

      {!data ? (
        <div className="dashboard-skeleton" aria-live="polite">
          <span className="sr-only">Loading dashboard...</span>
          <div />
          <div />
          <div />
          <div />
        </div>
      ) : (
        <>
          <div className="dashboard-layout">
            <div className="dashboard-main">
              <div className="kpi-grid" aria-label="Monitoring summary">
                <article className="kpi-card kpi-card-primary">
                  <FontAwesomeIcon
                    className="kpi-icon"
                    icon={faHospitalUser}
                    aria-hidden="true"
                  />
                  <p>Active patients</p>
                  <strong>{data.patients.active}</strong>
                  <span>Across current synthetic monitoring context</span>
                  <div className="kpi-sparkline" aria-hidden="true">
                    <i />
                    <i />
                    <i />
                    <i />
                    <i />
                    <i />
                    <i />
                  </div>
                </article>
                <article className="kpi-card kpi-card-alert">
                  <FontAwesomeIcon
                    className="kpi-icon"
                    icon={faBell}
                    aria-hidden="true"
                  />
                  <p>Active alerts</p>
                  <strong>{data.alerts.active}</strong>
                  <span>
                    {data.alerts.critical} critical demonstration alert
                    {data.alerts.critical === 1 ? '' : 's'}
                  </span>
                </article>
                <article className="kpi-card">
                  <FontAwesomeIcon
                    className="kpi-icon"
                    icon={faHeartPulse}
                    aria-hidden="true"
                  />
                  <p>Readings in range</p>
                  <strong>{data.vitals.readingsInRange}</strong>
                  <span>Based on demonstration rule checks</span>
                </article>
                <article className="kpi-card">
                  <FontAwesomeIcon
                    className="kpi-icon"
                    icon={faBolt}
                    aria-hidden="true"
                  />
                  <p>Running simulations</p>
                  <strong>{data.simulations.running}</strong>
                  <span>
                    {data.simulations.completed} completed in this range
                  </span>
                </article>
              </div>

              <section
                className="dashboard-insight-card"
                aria-labelledby="monitoring-summary-title"
              >
                <div className="section-heading compact-heading">
                  <div>
                    <p className="eyebrow">Monitoring intelligence</p>
                    <h3 id="monitoring-summary-title">Signal distribution</h3>
                  </div>
                  <span className="subtle-status">
                    Updated from secure summaries
                  </span>
                </div>
                <div className="distribution-grid">
                  <div>
                    <h4>Alert severity</h4>
                    <div className="distribution-list">
                      {Object.entries(data.alerts.bySeverity).map(
                        ([label, value]) => (
                          <div key={label}>
                            <span>{label}</span>
                            <strong>{value}</strong>
                            <i
                              style={{ width: `${Math.min(100, value * 15)}%` }}
                            />
                          </div>
                        ),
                      )}
                    </div>
                  </div>
                  <div>
                    <h4>Reading sources</h4>
                    <div className="distribution-list cyan-bars">
                      {Object.entries(data.vitals.bySource).map(
                        ([label, value]) => (
                          <div key={label}>
                            <span>{label}</span>
                            <strong>{value}</strong>
                            <i
                              style={{ width: `${Math.min(100, value * 15)}%` }}
                            />
                          </div>
                        ),
                      )}
                    </div>
                  </div>
                </div>
              </section>
            </div>
            <aside
              className="dashboard-context-panel"
              aria-label="Current system context"
            >
              <p className="eyebrow">Operational context</p>
              <h3>Monitoring status</h3>
              <dl className="context-list">
                <div>
                  <dt>New alerts</dt>
                  <dd>{data.alerts.new}</dd>
                </div>
                <div>
                  <dt>Acknowledged</dt>
                  <dd>{data.alerts.acknowledged}</dd>
                </div>
                <div>
                  <dt>Resolved</dt>
                  <dd>{data.alerts.resolved}</dd>
                </div>
                <div>
                  <dt>Simulations stopped</dt>
                  <dd>{data.simulations.stopped}</dd>
                </div>
              </dl>
              <div className="context-callout">
                <FontAwesomeIcon
                  icon={faWandMagicSparkles}
                  aria-hidden="true"
                />
                <p>
                  Use Alerts for lifecycle actions and Simulation for controlled
                  training signals.
                </p>
              </div>
            </aside>
          </div>
          {data.users ? (
            <section
              className="admin-insight-strip"
              aria-label="Administrator user summary"
            >
              <span className="eyebrow">Administrator-only summary</span>
              <span>
                <strong>{data.users.active}</strong> active users
              </span>
              <span>
                <strong>{data.users.doctors}</strong> doctors
              </span>
              <span>
                <strong>{data.users.nurses}</strong> nurses
              </span>
            </section>
          ) : null}
        </>
      )}
    </section>
  )
}
