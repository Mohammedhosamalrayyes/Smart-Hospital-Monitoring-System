import { HttpsError } from 'firebase-functions/v2/https'

export function invalidArgument(message = 'Invalid user-management request.') {
  return new HttpsError('invalid-argument', message)
}

export function alreadyExists(
  message = 'A user with this email already exists.',
) {
  return new HttpsError('already-exists', message)
}

export function notFound(message = 'The requested user was not found.') {
  return new HttpsError('not-found', message)
}

export function failedPrecondition(message: string) {
  return new HttpsError('failed-precondition', message)
}

export function internalError(message = 'User-management operation failed.') {
  return new HttpsError('internal', message)
}
