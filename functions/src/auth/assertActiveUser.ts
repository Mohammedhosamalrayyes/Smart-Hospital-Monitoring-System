import { inactiveAccountError } from './authErrors.js'
import { getActiveClaim } from './claims.js'
import type { CallableAuthContext } from './authTypes.js'

export function assertActiveUser(auth: CallableAuthContext) {
  if (!getActiveClaim(auth.token)) {
    throw inactiveAccountError()
  }

  return auth
}
