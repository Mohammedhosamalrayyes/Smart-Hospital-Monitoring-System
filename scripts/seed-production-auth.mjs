import { initializeApp, cert, getApps } from 'firebase-admin/app'
import { getAuth } from 'firebase-admin/auth'
import { FieldValue, getFirestore } from 'firebase-admin/firestore'
import { readFileSync } from 'node:fs'

const serviceAccountPath = process.env.GOOGLE_APPLICATION_CREDENTIALS

if (!serviceAccountPath) {
  throw new Error('GOOGLE_APPLICATION_CREDENTIALS is required.')
}

const serviceAccount = JSON.parse(readFileSync(serviceAccountPath, 'utf8'))

const app =
  getApps()[0] ??
  initializeApp({
    credential: cert(serviceAccount),
    projectId: 'smart-hospital-monitoring',
  })

const auth = getAuth(app)
const db = getFirestore(app)

const users = [
  {
    email: 'admin@smart-hospital.com',
    displayName: 'Synthetic Admin',
    role: 'admin',
    active: true,
  },
  {
    email: 'doctor@smart-hospital.com',
    displayName: 'Synthetic Doctor',
    role: 'doctor',
    active: true,
  },
  {
    email: 'nurse@smart-hospital.com',
    displayName: 'Synthetic Nurse',
    role: 'nurse',
    active: true,
  },
]

function normalizeSearch(value) {
  return value.trim().toLowerCase().replace(/\s+/g, ' ')
}

for (const user of users) {
  const record = await auth.getUserByEmail(user.email)

  await auth.updateUser(record.uid, {
    displayName: user.displayName,
    emailVerified: true,
    disabled: false,
  })

  await auth.setCustomUserClaims(record.uid, {
    role: user.role,
    active: user.active,
  })

  await db.collection('users').doc(record.uid).set(
    {
      uid: record.uid,
      email: user.email,
      normalizedEmail: user.email.toLowerCase(),
      displayName: user.displayName,
      normalizedDisplayName: normalizeSearch(user.displayName),
      role: user.role,
      status: user.active ? 'active' : 'inactive',
      createdBy: 'production-auth-seed',
      updatedBy: 'production-auth-seed',
      createdAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
      lastLoginAt: null,
      schemaVersion: 1,
    },
    { merge: true },
  )

  console.log(`${user.email} => ${user.role}, active`)
}

console.log('Production Firebase users seeded successfully.')