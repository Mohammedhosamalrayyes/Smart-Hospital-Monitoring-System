import { Navigate } from 'react-router-dom'
import type { AuthRole } from './authTypes'
import { hasAllowedRole } from './authTypes'
import { useAuth } from './useAuth'

export function RequireRole({
  allowedRoles,
  children,
}: {
  allowedRoles: readonly AuthRole[]
  children: React.ReactNode
}) {
  const auth = useAuth()

  if (!hasAllowedRole(auth.user?.role, allowedRoles)) {
    return <Navigate to="/unauthorized" replace />
  }

  return children
}
