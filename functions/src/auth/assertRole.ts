import { permissionDeniedError } from './authErrors.js'
import { getRoleClaim } from './claims.js'
import type { AuthRole, CallableAuthContext } from './authTypes.js'

export function assertRole(
  auth: CallableAuthContext,
  allowedRoles: readonly AuthRole[],
) {
  const role = getRoleClaim(auth.token)

  if (!allowedRoles.includes(role)) {
    throw permissionDeniedError()
  }

  return role
}

export function assertAdmin(auth: CallableAuthContext) {
  return assertRole(auth, ['admin'])
}
