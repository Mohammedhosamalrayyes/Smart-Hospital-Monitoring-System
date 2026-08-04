import {
  browserLocalPersistence,
  onIdTokenChanged,
  setPersistence,
  signInWithEmailAndPassword,
  signOut,
  type User,
  type UserCredential,
} from 'firebase/auth'
import { auth } from '../config/firebase'
import { parseAuthClaims, type AuthUser } from './authTypes'

export function subscribeToAuthChanges(callback: (user: User | null) => void) {
  return onIdTokenChanged(auth, callback)
}

export async function loginWithEmailPassword(
  email: string,
  password: string,
): Promise<UserCredential> {
  const normalizedEmail = email.trim().toLowerCase()

  if (!normalizedEmail || !password) {
    throw new Error('missing credentials')
  }

  await setPersistence(auth, browserLocalPersistence)

  return signInWithEmailAndPassword(auth, normalizedEmail, password)
}

export async function logout() {
  await signOut(auth)
}

export async function buildAuthUser(user: User): Promise<AuthUser> {
  const tokenResult = await user.getIdTokenResult(true)
  const claims = parseAuthClaims(tokenResult.claims)

  return {
    uid: user.uid,
    displayName: user.displayName || 'Staff User',
    role: claims.role,
    active: claims.active,
  }
}
