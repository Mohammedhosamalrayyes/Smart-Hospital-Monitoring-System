import { isValidRole, type AuthRole } from '../auth/authTypes.js'
import { invalidArgument } from './userErrors.js'
import type {
  ChangeUserRoleInput,
  CreateUserInput,
  ListUsersInput,
  SetUserStatusInput,
  UpdateUserProfileInput,
  UserStatus,
} from './userTypes.js'

const allowedListKeys = new Set([
  'search',
  'role',
  'status',
  'page',
  'pageSize',
])
const allowedCreateKeys = new Set([
  'email',
  'displayName',
  'role',
  'temporaryPassword',
])
const allowedUpdateKeys = new Set(['uid', 'displayName'])
const allowedRoleKeys = new Set(['uid', 'role'])
const allowedStatusKeys = new Set(['uid', 'status'])

export function normalizeEmail(value: string) {
  return value.trim().toLowerCase()
}

export function normalizeSearch(value: string) {
  return value.trim().toLowerCase().replace(/\s+/g, ' ')
}

export function validateEmail(value: unknown) {
  if (typeof value !== 'string') {
    throw invalidArgument('Email is required.')
  }

  const normalized = normalizeEmail(value)
  const isEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized)

  if (!isEmail || normalized.length > 150) {
    throw invalidArgument('Enter a valid email address.')
  }

  return normalized
}

export function validateDisplayName(value: unknown) {
  if (typeof value !== 'string') {
    throw invalidArgument('Display name is required.')
  }

  const displayName = value.trim().replace(/\s+/g, ' ')

  if (displayName.length < 2 || displayName.length > 120) {
    throw invalidArgument('Display name must be 2 to 120 characters.')
  }

  return displayName
}

export function validateTemporaryPassword(value: unknown) {
  if (typeof value !== 'string') {
    throw invalidArgument('Temporary password is required.')
  }

  if (
    value.length < 10 ||
    !/[A-Z]/.test(value) ||
    !/[a-z]/.test(value) ||
    !/[0-9]/.test(value)
  ) {
    throw invalidArgument(
      'Temporary password must be at least 10 characters and include uppercase, lowercase, and number characters.',
    )
  }

  return value
}

export function validateRole(value: unknown): AuthRole {
  if (!isValidRole(value)) {
    throw invalidArgument('Role must be Administrator, Doctor, or Nurse.')
  }

  return value
}

export function validateStatus(value: unknown): UserStatus {
  if (value !== 'active' && value !== 'inactive') {
    throw invalidArgument('Status must be active or inactive.')
  }

  return value
}

export function validateUid(value: unknown) {
  if (typeof value !== 'string' || value.trim().length < 8) {
    throw invalidArgument('A valid user id is required.')
  }

  return value.trim()
}

function assertAllowedKeys(
  data: Record<string, unknown>,
  allowed: Set<string>,
) {
  const unknownKey = Object.keys(data).find((key) => !allowed.has(key))

  if (unknownKey) {
    throw invalidArgument(`Field "${unknownKey}" is not allowed.`)
  }
}

function objectData(data: unknown) {
  if (typeof data !== 'object' || data === null || Array.isArray(data)) {
    throw invalidArgument()
  }

  return data as Record<string, unknown>
}

export function parseListUsersInput(data: unknown): ListUsersInput {
  const input = objectData(data ?? {})
  assertAllowedKeys(input, allowedListKeys)

  const role =
    input.role === undefined || input.role === 'all'
      ? 'all'
      : validateRole(input.role)
  const status =
    input.status === undefined || input.status === 'all'
      ? 'all'
      : validateStatus(input.status)
  const page = Number.isInteger(input.page) ? Number(input.page) : 1
  const pageSize = Number.isInteger(input.pageSize)
    ? Number(input.pageSize)
    : 10

  if (page < 1 || pageSize < 1 || pageSize > 50) {
    throw invalidArgument('Invalid pagination request.')
  }

  return {
    search:
      typeof input.search === 'string' ? normalizeSearch(input.search) : '',
    role,
    status,
    page,
    pageSize,
  }
}

export function parseCreateUserInput(data: unknown): CreateUserInput {
  const input = objectData(data)
  assertAllowedKeys(input, allowedCreateKeys)

  return {
    email: validateEmail(input.email),
    displayName: validateDisplayName(input.displayName),
    role: validateRole(input.role),
    temporaryPassword: validateTemporaryPassword(input.temporaryPassword),
  }
}

export function parseUpdateUserProfileInput(
  data: unknown,
): UpdateUserProfileInput {
  const input = objectData(data)
  assertAllowedKeys(input, allowedUpdateKeys)

  return {
    uid: validateUid(input.uid),
    displayName: validateDisplayName(input.displayName),
  }
}

export function parseChangeUserRoleInput(data: unknown): ChangeUserRoleInput {
  const input = objectData(data)
  assertAllowedKeys(input, allowedRoleKeys)

  return {
    uid: validateUid(input.uid),
    role: validateRole(input.role),
  }
}

export function parseSetUserStatusInput(data: unknown): SetUserStatusInput {
  const input = objectData(data)
  assertAllowedKeys(input, allowedStatusKeys)

  return {
    uid: validateUid(input.uid),
    status: validateStatus(input.status),
  }
}
