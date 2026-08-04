import { useEffect, useState } from 'react'
import { fetchHealthCheck, type HealthCheckResponse } from '../services/health'
import { firebaseProjectId } from '../config/firebase'
import { appConfig, runtimeConfigurationError } from '../config/appConfig'

type StatusState = {
  health?: HealthCheckResponse
  error?: string
  checkedAt?: string
}

export function SystemStatusPage() {
  const [status, setStatus] = useState<StatusState>({})
  const [isLoading, setIsLoading] = useState(false)

  async function runHealthCheck() {
    setIsLoading(true)
    try {
      const health = await fetchHealthCheck()
      setStatus({
        health,
        checkedAt: new Date().toLocaleString(),
      })
    } catch (error) {
      setStatus({
        error:
          error instanceof Error
            ? error.message
            : 'Unable to reach the local health function.',
        checkedAt: new Date().toLocaleString(),
      })
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    void runHealthCheck()
  }, [])

  return (
    <section className="page-panel" aria-labelledby="page-title">
      <p className="eyebrow">Local emulator visibility</p>
      <h1 id="page-title">System Status</h1>
      <p>
        This page checks the local Firebase Functions emulator health endpoint
        without using a real Firebase project.
      </p>
      {runtimeConfigurationError ? (
        <p className="error-text" role="alert">
          {runtimeConfigurationError}
        </p>
      ) : null}

      <dl className="status-grid">
        <div className="status-card">
          <dt>Frontend status</dt>
          <dd>Running locally</dd>
        </div>
        <div className="status-card">
          <dt>Firebase Functions emulator status</dt>
          <dd>{status.health?.status === 'ok' ? 'Reachable' : 'Pending'}</dd>
        </div>
        <div className="status-card">
          <dt>Current environment</dt>
          <dd>
            {appConfig.appEnv === 'local'
              ? 'Local Development'
              : appConfig.appEnv}
          </dd>
        </div>
        <div className="status-card">
          <dt>Demo project ID</dt>
          <dd>{firebaseProjectId}</dd>
        </div>
        <div className="status-card">
          <dt>Last health-check time</dt>
          <dd>{status.checkedAt || 'Not checked yet'}</dd>
        </div>
        <div className="status-card">
          <dt>Function service</dt>
          <dd>{status.health?.service || 'Waiting for emulator'}</dd>
        </div>
        <div className="status-card">
          <dt>Firebase emulator mode</dt>
          <dd>{appConfig.useFirebaseEmulators ? 'Enabled' : 'Disabled'}</dd>
        </div>
      </dl>

      {status.error ? <p className="error-text">{status.error}</p> : null}

      <div className="actions">
        <button
          className="primary-button"
          type="button"
          onClick={() => void runHealthCheck()}
          disabled={isLoading}
        >
          {isLoading ? 'Checking...' : 'Run health check'}
        </button>
      </div>
    </section>
  )
}
