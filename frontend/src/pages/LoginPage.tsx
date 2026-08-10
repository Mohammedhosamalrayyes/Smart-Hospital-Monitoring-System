import { faCheck, faHospital, faLock } from '@fortawesome/free-solid-svg-icons'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { useState } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import { normalizeAuthError } from '../auth/authErrors'
import { useAuth } from '../auth/useAuth'

function getSafeRedirect(value: unknown) {
  if (
    typeof value === 'object' &&
    value !== null &&
    'from' in value &&
    typeof value.from === 'string' &&
    value.from.startsWith('/') &&
    !value.from.startsWith('//')
  ) {
    return value.from
  }
  return '/dashboard'
}

export function LoginPage() {
  const auth = useAuth()
  const location = useLocation()
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  if (auth.status === 'authenticated')
    return <Navigate to="/dashboard" replace />
  if (auth.status === 'inactive')
    return <Navigate to="/account-inactive" replace />

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)
    if (!email.trim() || !password) {
      setError('Enter both email and password.')
      return
    }
    setIsSubmitting(true)
    try {
      await auth.login({ email, password })
      void navigate(getSafeRedirect(location.state), { replace: true })
    } catch (caughtError) {
      setError(normalizeAuthError(caughtError))
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <main className="login-page">
      <section
        className="login-story"
        aria-label="Smart Hospital Monitoring System introduction"
      >
        <div className="login-story-brand">
          <span className="brand-mark" aria-hidden="true">
            <FontAwesomeIcon icon={faHospital} />
          </span>
          <div>
            <strong>Smart Hospital</strong>
            <small>Monitoring System</small>
          </div>
        </div>
        <div className="login-story-copy">
          <p className="eyebrow">Smart clinical command center</p>
          <h1>See synthetic monitoring clearly.</h1>
          <p>
            A calm, secure workspace for exploring synthetic hospital-monitoring
            workflows in a local emulator environment.
          </p>
          <div className="login-signal-list" aria-label="Platform highlights">
            <span>
              <i aria-hidden="true">
                <FontAwesomeIcon icon={faCheck} />
              </i>{' '}
              Role-aware workspaces
            </span>
            <span>
              <i aria-hidden="true">
                <FontAwesomeIcon icon={faCheck} />
              </i>{' '}
              Demonstration data only
            </span>
            <span>
              <i aria-hidden="true">
                <FontAwesomeIcon icon={faCheck} />
              </i>{' '}
              No clinical decision-making
            </span>
          </div>
        </div>
        <div className="login-wave" aria-hidden="true">
          <span />
          <span />
          <span />
          <span />
          <span />
          <span />
        </div>
      </section>
      <section className="login-panel" aria-labelledby="login-title">
        <div className="login-panel-header">
          <span className="synthetic-badge">Local emulator</span>
          <span className="secure-login-cue">
            <FontAwesomeIcon icon={faLock} aria-hidden="true" /> Secure sign-in
          </span>
        </div>
        <h2 id="login-title">Sign in</h2>
        <p className="login-copy">
          Sign in with an approved synthetic demonstration account.
        </p>
        {error || auth.error ? (
          <div className="error-summary" role="alert" tabIndex={-1}>
            {error || auth.error}
          </div>
        ) : null}
        <form
          className="login-form"
          onSubmit={(event) => void handleSubmit(event)}
        >
          <label htmlFor="email">Email</label>
          <input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
          />
          <label htmlFor="password">Password</label>
          <div className="password-row">
            <input
              id="password"
              name="password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
            />
            <button
              type="button"
              className="password-toggle"
              onClick={() => setShowPassword((current) => !current)}
              aria-pressed={showPassword}
            >
              {showPassword ? 'Hide' : 'Show'}
            </button>
          </div>
          <button
            className="primary-button"
            type="submit"
            disabled={isSubmitting}
          >
            {isSubmitting ? 'Signing in...' : 'Sign in'}
          </button>
        </form>
        <p className="login-disclaimer">
          Synthetic demonstration environment only. Not for patient care or
          clinical decision-making.
        </p>
      </section>
    </main>
  )
}
