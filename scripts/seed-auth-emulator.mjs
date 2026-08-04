import { initializeApp, getApps } from 'firebase-admin/app'
import { getAuth } from 'firebase-admin/auth'
import { FieldValue, getFirestore } from 'firebase-admin/firestore'
import { pathToFileURL } from 'node:url'

const demoUsers = [
  {
    key: 'admin',
    email: 'admin.local@smart-hospital.local',
    displayName: 'Synthetic Admin',
    role: 'admin',
    active: true,
  },
  {
    key: 'doctor',
    email: 'doctor.local@smart-hospital.local',
    displayName: 'Synthetic Doctor',
    role: 'doctor',
    active: true,
  },
  {
    key: 'nurse',
    email: 'nurse.local@smart-hospital.local',
    displayName: 'Synthetic Nurse',
    role: 'nurse',
    active: true,
  },
  {
    key: 'inactive',
    email: 'inactive.local@smart-hospital.local',
    displayName: 'Synthetic Inactive Staff',
    role: 'nurse',
    active: false,
  },
]

function readOption(name) {
  const prefix = `--${name}=`
  const option = process.argv.find((argument) => argument.startsWith(prefix))

  return option ? option.slice(prefix.length) : null
}

function requireEmulatorEnvironment(projectId) {
  if (!projectId.startsWith('demo-')) {
    throw new Error('Refusing to seed auth outside a demo Firebase project.')
  }

  if (!process.env.FIREBASE_AUTH_EMULATOR_HOST) {
    throw new Error('FIREBASE_AUTH_EMULATOR_HOST is required.')
  }

  if (!process.env.FIRESTORE_EMULATOR_HOST) {
    throw new Error('FIRESTORE_EMULATOR_HOST is required.')
  }
}

function appForProject(projectId) {
  return getApps()[0] ?? initializeApp({ projectId })
}

function normalizeSearch(value) {
  return value.trim().toLowerCase().replace(/\s+/g, ' ')
}

async function upsertUser({ auth, db, user, password }) {
  let record

  try {
    record = await auth.getUserByEmail(user.email)
    record = await auth.updateUser(record.uid, {
      email: user.email,
      displayName: user.displayName,
      password,
      disabled: false,
      emailVerified: true,
    })
  } catch (error) {
    if (error?.code !== 'auth/user-not-found') {
      throw error
    }

    record = await auth.createUser({
      email: user.email,
      displayName: user.displayName,
      password,
      emailVerified: true,
      disabled: false,
    })
  }

  await auth.setCustomUserClaims(record.uid, {
    role: user.role,
    active: user.active,
  })

  await db
    .collection('users')
    .doc(record.uid)
    .set(
      {
        uid: record.uid,
        email: user.email,
        normalizedEmail: user.email.toLowerCase(),
        displayName: user.displayName,
        normalizedDisplayName: normalizeSearch(user.displayName),
        role: user.role,
        status: user.active ? 'active' : 'inactive',
        createdBy: 'local-auth-seed',
        updatedBy: 'local-auth-seed',
        createdAt: FieldValue.serverTimestamp(),
        lastLoginAt: null,
        schemaVersion: 1,
        updatedAt: FieldValue.serverTimestamp(),
      },
      { merge: true },
    )

  return {
    key: user.key,
    uid: record.uid,
    email: user.email,
    role: user.role,
    active: user.active,
  }
}

export async function seedAuthEmulator({
  projectId = process.env.GCLOUD_PROJECT ??
    process.env.GOOGLE_CLOUD_PROJECT ??
    readOption('project') ??
    'demo-smart-hospital-gaza',
  demoPassword = process.env.SMART_HOSPITAL_DEMO_PASSWORD ??
    readOption('password'),
} = {}) {
  requireEmulatorEnvironment(projectId)

  if (!demoPassword || demoPassword.length < 8) {
    throw new Error(
      'Provide SMART_HOSPITAL_DEMO_PASSWORD or --password with a local emulator password.',
    )
  }

  const app = appForProject(projectId)
  const auth = getAuth(app)
  const db = getFirestore(app)

  const users = []

  for (const user of demoUsers) {
    users.push(await upsertUser({ auth, db, user, password: demoPassword }))
  }

  return {
    projectId,
    users,
  }
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  seedAuthEmulator()
    .then((result) => {
      console.log(`Seeded ${result.users.length} local emulator auth users.`)
      for (const user of result.users) {
        console.log(
          `${user.key}: ${user.email} (${user.role}, ${
            user.active ? 'active' : 'inactive'
          })`,
        )
      }
    })
    .catch((error) => {
      console.error(error instanceof Error ? error.message : String(error))
      process.exitCode = 1
    })
}
