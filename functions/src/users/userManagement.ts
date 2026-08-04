import { HttpsError } from 'firebase-functions/v2/https'
import { buildAccessContext } from '../auth/accessContext.js'
import { assertAdmin } from '../auth/assertRole.js'
import type { CallableAuthContext } from '../auth/authTypes.js'
import { writeUserAuditLog } from './userAuditService.js'
import { setManagedUserClaims } from './userClaimsService.js'
import {
  alreadyExists,
  failedPrecondition,
  internalError,
} from './userErrors.js'
import {
  adminAuth,
  adminDb,
  countActiveAdmins,
  createUserProfile,
  getUserProfile,
  listUserProfiles,
  updateRoleMirror,
  updateStatusMirror,
  updateUserProfileDisplayName,
} from './userRepository.js'
import {
  parseChangeUserRoleInput,
  parseCreateUserInput,
  parseListUsersInput,
  parseSetUserStatusInput,
  parseUpdateUserProfileInput,
} from './userValidation.js'

function assertActiveAdmin(auth: CallableAuthContext | null | undefined) {
  const context = buildAccessContext(auth)
  assertAdmin({
    uid: context.uid,
    token: { role: context.role, active: context.active },
  })

  return context
}

function rethrowSafe(error: unknown): never {
  if (error instanceof HttpsError) {
    throw error
  }

  throw internalError()
}

async function ensureNotLastActiveAdmin(uid: string) {
  const db = adminDb()
  const profile = await getUserProfile(db, uid)

  if (profile.role === 'admin' && profile.status === 'active') {
    const activeAdmins = await countActiveAdmins(db)

    if (activeAdmins <= 1) {
      throw failedPrecondition('The last active administrator is protected.')
    }
  }

  return profile
}

export async function listManagedUsers(
  auth: CallableAuthContext | null | undefined,
  data: unknown,
) {
  try {
    assertActiveAdmin(auth)

    return listUserProfiles(adminDb(), parseListUsersInput(data))
  } catch (error) {
    rethrowSafe(error)
  }
}

export async function createManagedUser(
  authContext: CallableAuthContext | null | undefined,
  data: unknown,
) {
  const context = assertActiveAdmin(authContext)
  const input = parseCreateUserInput(data)
  const auth = adminAuth()
  const db = adminDb()
  let uid: string | null = null

  try {
    try {
      await auth.getUserByEmail(input.email)
      throw alreadyExists()
    } catch (error) {
      if (error instanceof HttpsError) {
        throw error
      }

      if (
        typeof error === 'object' &&
        error !== null &&
        'code' in error &&
        error.code !== 'auth/user-not-found'
      ) {
        throw error
      }
    }

    const record = await auth.createUser({
      email: input.email,
      displayName: input.displayName,
      password: input.temporaryPassword,
      disabled: false,
      emailVerified: true,
    })
    uid = record.uid

    await setManagedUserClaims(auth, record.uid, input.role, true)
    await createUserProfile(db, record, input, context.uid)
    await writeUserAuditLog(db, {
      action: 'user_created',
      actorUid: context.uid,
      targetId: record.uid,
      changedFields: ['email', 'displayName', 'role', 'status'],
      success: true,
    })

    return getUserProfile(db, record.uid)
  } catch (error) {
    if (uid) {
      await auth.deleteUser(uid).catch(() => undefined)
    }

    rethrowSafe(error)
  }
}

export async function updateManagedUserProfile(
  authContext: CallableAuthContext | null | undefined,
  data: unknown,
) {
  const context = assertActiveAdmin(authContext)
  const input = parseUpdateUserProfileInput(data)
  const auth = adminAuth()
  const db = adminDb()

  try {
    await getUserProfile(db, input.uid)
    await updateUserProfileDisplayName(
      auth,
      db,
      input.uid,
      input.displayName,
      context.uid,
    )
    await writeUserAuditLog(db, {
      action: 'user_profile_updated',
      actorUid: context.uid,
      targetId: input.uid,
      changedFields: ['displayName'],
      success: true,
    })

    return getUserProfile(db, input.uid)
  } catch (error) {
    rethrowSafe(error)
  }
}

export async function changeManagedUserRole(
  authContext: CallableAuthContext | null | undefined,
  data: unknown,
) {
  const context = assertActiveAdmin(authContext)
  const input = parseChangeUserRoleInput(data)
  const auth = adminAuth()
  const db = adminDb()

  try {
    if (input.uid === context.uid && input.role !== 'admin') {
      throw failedPrecondition('Administrators cannot remove their own role.')
    }

    const current = await ensureNotLastActiveAdmin(input.uid)

    if (current.role === input.role) {
      return current
    }

    await setManagedUserClaims(
      auth,
      input.uid,
      input.role,
      current.status === 'active',
    )
    await updateRoleMirror(db, input.uid, input.role, context.uid)
    await writeUserAuditLog(db, {
      action: 'user_role_changed',
      actorUid: context.uid,
      targetId: input.uid,
      changedFields: ['role'],
      success: true,
    })

    return getUserProfile(db, input.uid)
  } catch (error) {
    rethrowSafe(error)
  }
}

export async function setManagedUserStatus(
  authContext: CallableAuthContext | null | undefined,
  data: unknown,
) {
  const context = assertActiveAdmin(authContext)
  const input = parseSetUserStatusInput(data)
  const auth = adminAuth()
  const db = adminDb()

  try {
    if (input.uid === context.uid && input.status === 'inactive') {
      throw failedPrecondition('Administrators cannot deactivate themselves.')
    }

    const current =
      input.status === 'inactive'
        ? await ensureNotLastActiveAdmin(input.uid)
        : await getUserProfile(db, input.uid)

    if (current.status === input.status) {
      return current
    }

    await auth.updateUser(input.uid, { disabled: input.status === 'inactive' })
    await setManagedUserClaims(
      auth,
      input.uid,
      current.role,
      input.status === 'active',
    )
    await updateStatusMirror(db, input.uid, input.status, context.uid)
    await writeUserAuditLog(db, {
      action: input.status === 'active' ? 'user_activated' : 'user_deactivated',
      actorUid: context.uid,
      targetId: input.uid,
      changedFields: ['status', 'active'],
      success: true,
    })

    return getUserProfile(db, input.uid)
  } catch (error) {
    rethrowSafe(error)
  }
}
