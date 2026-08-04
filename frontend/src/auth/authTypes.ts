import type { User } from 'firebase/auth'

export const authRoles = ['admin', 'doctor', 'nurse'] as const

export type AuthRole = (typeof authRoles)[number]
export type AccountStatus = 'active' | 'inactive'
export type AuthStatus =
  'loading' | 'authenticated' | 'unauthenticated' | 'inactive' | 'error'

export type AuthClaims = {
  role: AuthRole
  active: boolean
}

export type AuthUser = {
  uid: string
  displayName: string
  role: AuthRole
  active: boolean
}

export type AuthState = {
  status: AuthStatus
  user: AuthUser | null
  firebaseUser: User | null
  error: string | null
}

export type LoginCredentials = {
  email: string
  password: string
}

export type UserProfile = {
  uid: string
  email: string | null
  displayName: string
  role: AuthRole
  status: AccountStatus
  createdAt: unknown
  updatedAt: unknown
  lastLoginAt: unknown
  createdBy: string
  schemaVersion: 1
}

export function isValidRole(value: unknown): value is AuthRole {
  return typeof value === 'string' && authRoles.includes(value as AuthRole)
}

export function hasAllowedRole(
  role: AuthRole | null | undefined,
  allowedRoles: readonly AuthRole[],
) {
  return Boolean(role && allowedRoles.includes(role))
}

export function getRoleLabel(role: AuthRole) {
  const labels: Record<AuthRole, string> = {
    admin: 'Administrator',
    doctor: 'Doctor',
    nurse: 'Nurse',
  }

  return labels[role]
}

export function parseAuthClaims(claims: Record<string, unknown>): AuthClaims {
  if (!isValidRole(claims.role)) {
    throw new Error('AUTH_INVALID_ROLE')
  }

  if (typeof claims.active !== 'boolean') {
    throw new Error('AUTH_INVALID_ACTIVE_STATUS')
  }

  return {
    role: claims.role,
    active: claims.active,
  }
}

export function toUserProfile(data: Record<string, unknown>): UserProfile {
  const role = data.role
  const status = data.status

  if (!isValidRole(role)) {
    throw new Error('Invalid user profile role.')
  }

  if (status !== 'active' && status !== 'inactive') {
    throw new Error('Invalid user profile status.')
  }

  return {
    uid: typeof data.uid === 'string' ? data.uid : '',
    email: typeof data.email === 'string' ? data.email : null,
    displayName:
      typeof data.displayName === 'string' ? data.displayName : 'Staff User',
    role,
    status,
    createdAt: data.createdAt ?? null,
    updatedAt: data.updatedAt ?? null,
    lastLoginAt: data.lastLoginAt ?? null,
    createdBy: typeof data.createdBy === 'string' ? data.createdBy : 'system',
    schemaVersion: 1,
  }
}
