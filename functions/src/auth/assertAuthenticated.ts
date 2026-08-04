import { unauthenticatedError } from './authErrors.js'
import type { CallableAuthContext } from './authTypes.js'

export function assertAuthenticated(
  auth: CallableAuthContext | null | undefined,
) {
  if (!auth?.uid) {
    throw unauthenticatedError()
  }

  return auth
}
