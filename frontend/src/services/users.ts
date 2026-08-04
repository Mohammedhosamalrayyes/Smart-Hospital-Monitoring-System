import { httpsCallable } from 'firebase/functions'
import { functions } from '../config/firebase'
import type { AuthRole, AccountStatus, UserProfile } from '../auth/authTypes'

export type UserListFilters = {
  search: string
  role: AuthRole | 'all'
  status: AccountStatus | 'all'
  page: number
  pageSize: number
}

export type UserListResult = {
  users: UserProfile[]
  page: number
  pageSize: number
  total: number
  hasNextPage: boolean
}

export type CreateUserRequest = {
  displayName: string
  email: string
  role: AuthRole
  temporaryPassword: string
}

export async function listManagedUsers(filters: UserListFilters) {
  const callable = httpsCallable<UserListFilters, UserListResult>(
    functions,
    'listManagedUsersCallable',
  )
  const result = await callable(filters)

  return result.data
}

export async function createManagedUser(input: CreateUserRequest) {
  const callable = httpsCallable<CreateUserRequest, UserProfile>(
    functions,
    'createManagedUserCallable',
  )
  const result = await callable(input)

  return result.data
}

export async function updateManagedUserProfile(input: {
  uid: string
  displayName: string
}) {
  const callable = httpsCallable<
    { uid: string; displayName: string },
    UserProfile
  >(functions, 'updateManagedUserProfileCallable')
  const result = await callable(input)

  return result.data
}

export async function changeManagedUserRole(input: {
  uid: string
  role: AuthRole
}) {
  const callable = httpsCallable<{ uid: string; role: AuthRole }, UserProfile>(
    functions,
    'changeManagedUserRoleCallable',
  )
  const result = await callable(input)

  return result.data
}

export async function setManagedUserStatus(input: {
  uid: string
  status: AccountStatus
}) {
  const callable = httpsCallable<
    { uid: string; status: AccountStatus },
    UserProfile
  >(functions, 'setManagedUserStatusCallable')
  const result = await callable(input)

  return result.data
}
