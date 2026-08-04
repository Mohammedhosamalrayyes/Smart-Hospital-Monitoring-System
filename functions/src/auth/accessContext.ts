import { assertActiveUser } from './assertActiveUser.js'
import { assertAuthenticated } from './assertAuthenticated.js'
import { getActiveClaim, getDisplayNameClaim, getRoleClaim } from './claims.js'
import type { AccessContext, CallableAuthContext } from './authTypes.js'

export function buildAccessContext(
  auth: CallableAuthContext | null | undefined,
): AccessContext {
  const authenticated = assertAuthenticated(auth)
  assertActiveUser(authenticated)

  return {
    uid: authenticated.uid,
    role: getRoleClaim(authenticated.token),
    active: getActiveClaim(authenticated.token),
    displayName: getDisplayNameClaim(authenticated.token),
  }
}
