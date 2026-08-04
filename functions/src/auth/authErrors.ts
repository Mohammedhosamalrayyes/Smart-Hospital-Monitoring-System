import { HttpsError } from 'firebase-functions/v2/https'

export function unauthenticatedError() {
  return new HttpsError('unauthenticated', 'Sign in is required.')
}

export function inactiveAccountError() {
  return new HttpsError('permission-denied', 'This account is inactive.')
}

export function permissionDeniedError() {
  return new HttpsError('permission-denied', 'Insufficient permissions.')
}

export function invalidClaimsError() {
  return new HttpsError('permission-denied', 'Invalid access claims.')
}
