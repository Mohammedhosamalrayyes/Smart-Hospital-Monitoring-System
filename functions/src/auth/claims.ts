import { invalidClaimsError } from './authErrors.js'
import { isValidRole, type AuthRole } from './authTypes.js'

export function getRoleClaim(token: Record<string, unknown>): AuthRole {
  const role = token.role

  if (!isValidRole(role)) {
    throw invalidClaimsError()
  }

  return role
}

export function getActiveClaim(token: Record<string, unknown>) {
  const active = token.active

  if (typeof active !== 'boolean') {
    throw invalidClaimsError()
  }

  return active
}

export function getDisplayNameClaim(token: Record<string, unknown>) {
  return typeof token.name === 'string' && token.name.length > 0
    ? token.name
    : 'Staff User'
}
