import { getApps, initializeApp } from 'firebase-admin/app'
import { getAuth, type Auth } from 'firebase-admin/auth'
import {
  FieldValue,
  getFirestore,
  type Firestore,
  type QueryDocumentSnapshot,
} from 'firebase-admin/firestore'
import { notFound } from './userErrors.js'
import { normalizeSearch } from './userValidation.js'
import type {
  CreateUserInput,
  ListUsersInput,
  ListUsersResult,
  UserProfile,
  UserStatus,
} from './userTypes.js'
import type { AuthRole } from '../auth/authTypes.js'

function ensureAdminApp() {
  return getApps()[0] ?? initializeApp()
}

export function adminAuth() {
  return getAuth(ensureAdminApp())
}

export function adminDb() {
  return getFirestore(ensureAdminApp())
}

function profileFromSnapshot(snapshot: QueryDocumentSnapshot): UserProfile {
  const data = snapshot.data() as Record<string, unknown>

  return {
    uid: typeof data.uid === 'string' ? data.uid : snapshot.id,
    email: typeof data.email === 'string' ? data.email : '',
    normalizedEmail:
      typeof data.normalizedEmail === 'string'
        ? data.normalizedEmail
        : typeof data.email === 'string'
          ? data.email.toLowerCase()
          : '',
    displayName:
      typeof data.displayName === 'string' ? data.displayName : 'Staff User',
    normalizedDisplayName:
      typeof data.normalizedDisplayName === 'string'
        ? data.normalizedDisplayName
        : typeof data.displayName === 'string'
          ? normalizeSearch(data.displayName)
          : '',
    role:
      data.role === 'admin' || data.role === 'doctor' || data.role === 'nurse'
        ? data.role
        : 'nurse',
    status: data.status === 'inactive' ? 'inactive' : 'active',
    createdAt: data.createdAt ?? null,
    updatedAt: data.updatedAt ?? null,
    lastLoginAt: data.lastLoginAt ?? null,
    createdBy: typeof data.createdBy === 'string' ? data.createdBy : 'system',
    updatedBy: typeof data.updatedBy === 'string' ? data.updatedBy : 'system',
    schemaVersion: 1,
  }
}

export async function getUserProfile(db: Firestore, uid: string) {
  const snapshot = await db.collection('users').doc(uid).get()

  if (!snapshot.exists) {
    throw notFound()
  }

  return profileFromSnapshot(snapshot as QueryDocumentSnapshot)
}

export async function listUserProfiles(
  db: Firestore,
  input: ListUsersInput,
): Promise<ListUsersResult> {
  const snapshot = await db.collection('users').get()
  const search = normalizeSearch(input.search ?? '')

  const filtered = snapshot.docs
    .map((doc) => profileFromSnapshot(doc))
    .filter((profile) => {
      const roleMatches =
        !input.role || input.role === 'all' || profile.role === input.role
      const statusMatches =
        !input.status ||
        input.status === 'all' ||
        profile.status === input.status
      const searchMatches =
        !search ||
        profile.normalizedEmail.includes(search) ||
        profile.normalizedDisplayName.includes(search)

      return roleMatches && statusMatches && searchMatches
    })
    .sort((a, b) => {
      const byEmail = a.normalizedEmail.localeCompare(b.normalizedEmail)
      return byEmail !== 0 ? byEmail : a.uid.localeCompare(b.uid)
    })

  const page = input.page ?? 1
  const pageSize = input.pageSize ?? 10
  const start = (page - 1) * pageSize
  const users = filtered.slice(start, start + pageSize)

  return {
    users,
    page,
    pageSize,
    total: filtered.length,
    hasNextPage: start + pageSize < filtered.length,
  }
}

export async function createUserProfile(
  db: Firestore,
  record: { uid: string },
  input: CreateUserInput,
  actorUid: string,
) {
  await db
    .collection('users')
    .doc(record.uid)
    .create({
      uid: record.uid,
      email: input.email,
      normalizedEmail: input.email,
      displayName: input.displayName,
      normalizedDisplayName: normalizeSearch(input.displayName),
      role: input.role,
      status: 'active',
      createdAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
      lastLoginAt: null,
      createdBy: actorUid,
      updatedBy: actorUid,
      schemaVersion: 1,
    })
}

export async function updateUserProfileDisplayName(
  auth: Auth,
  db: Firestore,
  uid: string,
  displayName: string,
  actorUid: string,
) {
  await auth.updateUser(uid, { displayName })
  await db
    .collection('users')
    .doc(uid)
    .update({
      displayName,
      normalizedDisplayName: normalizeSearch(displayName),
      updatedAt: FieldValue.serverTimestamp(),
      updatedBy: actorUid,
    })
}

export async function updateRoleMirror(
  db: Firestore,
  uid: string,
  role: AuthRole,
  actorUid: string,
) {
  await db.collection('users').doc(uid).update({
    role,
    updatedAt: FieldValue.serverTimestamp(),
    updatedBy: actorUid,
  })
}

export async function updateStatusMirror(
  db: Firestore,
  uid: string,
  status: UserStatus,
  actorUid: string,
) {
  await db.collection('users').doc(uid).update({
    status,
    updatedAt: FieldValue.serverTimestamp(),
    updatedBy: actorUid,
  })
}

export async function countActiveAdmins(db: Firestore) {
  const snapshot = await db
    .collection('users')
    .where('role', '==', 'admin')
    .where('status', '==', 'active')
    .get()

  return snapshot.size
}
