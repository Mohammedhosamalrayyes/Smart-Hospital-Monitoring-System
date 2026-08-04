import { HttpsError } from 'firebase-functions/v2/https'

export function patientInvalidArgument(
  message = 'The patient request is invalid.',
) {
  return new HttpsError('invalid-argument', message)
}

export function patientNotFound() {
  return new HttpsError(
    'not-found',
    'The synthetic patient record was not found.',
  )
}

export function patientPermissionDenied() {
  return new HttpsError(
    'permission-denied',
    'Your role cannot perform this patient operation.',
  )
}
