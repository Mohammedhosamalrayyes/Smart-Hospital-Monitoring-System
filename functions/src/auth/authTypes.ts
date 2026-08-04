export const authRoles = ['admin', 'doctor', 'nurse'] as const

export type AuthRole = (typeof authRoles)[number]

export type AccessContext = {
  uid: string
  role: AuthRole
  active: boolean
  displayName: string
}

export type CallableAuthContext = {
  uid: string
  token: Record<string, unknown>
}

export function isValidRole(value: unknown): value is AuthRole {
  return typeof value === 'string' && authRoles.includes(value as AuthRole)
}
