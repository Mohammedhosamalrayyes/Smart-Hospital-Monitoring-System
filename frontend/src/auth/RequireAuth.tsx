import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from './useAuth'

function getSafeReturnPath(pathname: string, search: string) {
  if (!pathname.startsWith('/') || pathname.startsWith('//')) {
    return '/dashboard'
  }

  return `${pathname}${search}`
}

export function AuthLoadingPage() {
  return (
    <main className="auth-loading" aria-busy="true">
      <p>Checking secure session...</p>
    </main>
  )
}

export function RequireAuth({ children }: { children: React.ReactNode }) {
  const auth = useAuth()
  const location = useLocation()

  if (auth.status === 'loading') {
    return <AuthLoadingPage />
  }

  if (auth.status === 'inactive') {
    return <Navigate to="/account-inactive" replace />
  }

  if (auth.status === 'unauthenticated' || auth.status === 'error') {
    return (
      <Navigate
        to="/login"
        replace
        state={{ from: getSafeReturnPath(location.pathname, location.search) }}
      />
    )
  }

  return children
}
