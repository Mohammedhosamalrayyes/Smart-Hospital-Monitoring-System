export function normalizeServiceError(error: unknown, fallback: string) {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String(error.code)
      : error instanceof Error
        ? error.message
        : ''

  if (code.includes('permission-denied'))
    return 'Permission denied for this action.'
  if (code.includes('unauthenticated'))
    return 'Your session has expired. Sign in again.'
  if (code.includes('unavailable') || code.includes('network')) {
    return 'The local service is temporarily unavailable. Retry shortly.'
  }
  if (code.includes('not-found'))
    return 'The requested synthetic record was not found.'
  return fallback
}
