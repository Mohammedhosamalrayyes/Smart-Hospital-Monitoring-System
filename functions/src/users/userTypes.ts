import type { AuthRole } from '../auth/authTypes.js'

export const userStatuses = ['active', 'inactive'] as const

export type UserStatus = (typeof userStatuses)[number]

export type UserProfile = {
  uid: string
  email: string
  normalizedEmail: string
  displayName: string
  normalizedDisplayName: string
  role: AuthRole
  status: UserStatus
  createdAt: unknown
  updatedAt: unknown
  lastLoginAt: unknown
  createdBy: string
  updatedBy: string
  schemaVersion: 1
}

export type SafeUserProfile = UserProfile

export type ListUsersInput = {
  search?: string
  role?: AuthRole | 'all'
  status?: UserStatus | 'all'
  page?: number
  pageSize?: number
}

export type ListUsersResult = {
  users: SafeUserProfile[]
  page: number
  pageSize: number
  total: number
  hasNextPage: boolean
}

export type CreateUserInput = {
  email: string
  displayName: string
  role: AuthRole
  temporaryPassword: string
}

export type UpdateUserProfileInput = {
  uid: string
  displayName: string
}

export type ChangeUserRoleInput = {
  uid: string
  role: AuthRole
}

export type SetUserStatusInput = {
  uid: string
  status: UserStatus
}

export type UserManagementAction =
  | 'user_created'
  | 'user_profile_updated'
  | 'user_role_changed'
  | 'user_activated'
  | 'user_deactivated'

export type AuditLogInput = {
  action: UserManagementAction
  actorUid: string
  targetId: string
  changedFields: string[]
  success: boolean
}
