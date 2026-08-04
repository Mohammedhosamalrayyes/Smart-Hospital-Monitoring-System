import { NavLink } from 'react-router-dom'
import { useAuth } from '../auth/useAuth'

export function UnauthorizedPage() {
  return (
    <section className="page-panel" aria-labelledby="page-title">
      <p className="eyebrow">Access control</p>
      <h1 id="page-title">Unauthorized</h1>
      <p>Your current role cannot access this page.</p>
      <NavLink className="button-link" to="/dashboard">
        Return to dashboard
      </NavLink>
    </section>
  )
}

export function AccountInactivePage() {
  const auth = useAuth()

  return (
    <section className="page-panel" aria-labelledby="page-title">
      <p className="eyebrow">Account status</p>
      <h1 id="page-title">Account Inactive</h1>
      <p>
        This account is inactive and cannot access protected hospital system
        areas. Contact an administrator if this is unexpected.
      </p>
      <button
        className="primary-button"
        type="button"
        onClick={() => void auth.logout()}
      >
        Sign out
      </button>
    </section>
  )
}
