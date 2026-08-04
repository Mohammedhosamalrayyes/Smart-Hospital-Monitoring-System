export function normalizeAuthError(error: unknown) {
  const code =
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    typeof error.code === 'string'
      ? error.code
      : error instanceof Error
        ? error.message
        : 'unknown'

  if (
    code.includes('invalid-credential') ||
    code.includes('wrong-password') ||
    code.includes('user-not-found') ||
    code.includes('INVALID_LOGIN_CREDENTIALS')
  ) {
    return 'The email or password is incorrect.'
  }

  if (code.includes('invalid-email')) {
    return 'Enter a valid email address.'
  }

  if (code.includes('too-many-requests')) {
    return 'Too many attempts. Wait a moment and try again.'
  }

  if (code.includes('user-disabled')) {
    return 'This account is disabled. Contact an administrator.'
  }

  if (
    code.includes('network-request-failed') ||
    code.includes('auth/emulator-config-failed')
  ) {
    return 'Authentication service is unavailable. Check the local emulator.'
  }

  if (
    code === 'AUTH_INVALID_ROLE' ||
    code === 'AUTH_INVALID_ACTIVE_STATUS' ||
    code.includes('missing role')
  ) {
    return 'This account is not authorized for the system.'
  }

  if (code.includes('missing credentials')) {
    return 'Enter both email and password.'
  }

  return 'Unable to sign in. Check your credentials and try again.'
}
