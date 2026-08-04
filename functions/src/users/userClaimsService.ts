import type { Auth } from 'firebase-admin/auth'
import type { AuthRole } from '../auth/authTypes.js'

export async function setManagedUserClaims(
  auth: Auth,
  uid: string,
  role: AuthRole,
  active: boolean,
) {
  await auth.setCustomUserClaims(uid, { role, active })
}
