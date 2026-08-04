import {
  initializeApp as initializeAdminApp,
  getApps,
} from 'firebase-admin/app'
import { getAuth as getAdminAuth } from 'firebase-admin/auth'
import { getFirestore } from 'firebase-admin/firestore'
import { randomUUID } from 'node:crypto'
import { initializeApp } from 'firebase/app'
import {
  connectAuthEmulator,
  getAuth,
  signInWithEmailAndPassword,
} from 'firebase/auth'
import {
  connectFunctionsEmulator,
  getFunctions,
  httpsCallable,
} from 'firebase/functions'
import { seedAuthEmulator } from './seed-auth-emulator.mjs'

const projectId = 'demo-smart-hospital-gaza'
const demoPassword = `Phase4${randomUUID()}Aa1`

function assert(condition, message) {
  if (!condition) {
    throw new Error(message)
  }
}

function adminApp() {
  return getApps()[0] ?? initializeAdminApp({ projectId })
}

function clientApp(name) {
  const app = initializeApp(
    {
      apiKey: 'demo-api-key',
      authDomain: `${projectId}.firebaseapp.com`,
      projectId,
      appId: `demo-${name}`,
    },
    `phase4-${name}-${randomUUID()}`,
  )
  const auth = getAuth(app)
  const functions = getFunctions(app)

  connectAuthEmulator(auth, 'http://127.0.0.1:9099', {
    disableWarnings: true,
  })
  connectFunctionsEmulator(functions, '127.0.0.1', 5001)

  return { auth, functions }
}

async function signIn(seedResult, key) {
  const seedUser = seedResult.users.find((user) => user.key === key)
  assert(seedUser, `Seeded ${key} user is missing.`)

  const client = clientApp(key)
  await signInWithEmailAndPassword(client.auth, seedUser.email, demoPassword)

  return {
    ...client,
    seedUser,
  }
}

function call(functions, name, data) {
  return httpsCallable(functions, name)(data).then((result) => result.data)
}

async function expectCallableDenied(functions, name, data) {
  try {
    await call(functions, name, data)
  } catch (error) {
    assert(
      error?.code === 'functions/permission-denied',
      `${name} should be permission denied.`,
    )
    return
  }

  throw new Error(`${name} unexpectedly succeeded.`)
}

async function expectCallablePrecondition(functions, name, data) {
  try {
    await call(functions, name, data)
  } catch (error) {
    assert(
      error?.code === 'functions/failed-precondition',
      `${name} should be rejected by a business protection.`,
    )
    return
  }

  throw new Error(`${name} unexpectedly succeeded.`)
}

async function expectCallableAlreadyExists(functions, name, data) {
  try {
    await call(functions, name, data)
  } catch (error) {
    assert(
      error?.code === 'functions/already-exists',
      `${name} should reject duplicate email addresses.`,
    )
    return
  }

  throw new Error(`${name} unexpectedly succeeded.`)
}

async function run() {
  process.env.GCLOUD_PROJECT = projectId
  process.env.GOOGLE_CLOUD_PROJECT = projectId

  const seedResult = await seedAuthEmulator({ projectId, demoPassword })
  const admin = await signIn(seedResult, 'admin')
  const doctor = await signIn(seedResult, 'doctor')
  const nurse = await signIn(seedResult, 'nurse')

  const adminAuth = getAdminAuth(adminApp())
  const db = getFirestore(adminApp())

  const initialList = await call(admin.functions, 'listManagedUsersCallable', {
    search: 'synthetic',
    role: 'all',
    status: 'all',
    page: 1,
    pageSize: 10,
  })
  assert(
    initialList.users.length >= 4,
    'Admin list should include seeded users.',
  )

  const created = await call(admin.functions, 'createManagedUserCallable', {
    displayName: 'Synthetic Phase Four Doctor',
    email: `phase4.${Date.now()}@smart-hospital.local`,
    role: 'doctor',
    temporaryPassword: `Temp${randomUUID()}Aa1`,
  })
  assert(created.uid, 'Created user should include a uid.')
  assert(created.role === 'doctor', 'Created user role should be doctor.')
  assert(
    !('temporaryPassword' in created),
    'Temporary password must not be returned.',
  )
  assert(!('password' in created), 'Password must not be returned.')

  const createdRecord = await adminAuth.getUser(created.uid)
  assert(
    createdRecord.customClaims?.role === 'doctor',
    'Role claim was not set.',
  )
  assert(
    createdRecord.customClaims?.active === true,
    'Active claim was not set.',
  )

  const createdProfile = await db.collection('users').doc(created.uid).get()
  assert(createdProfile.exists, 'Created user profile was not written.')
  const createdData = createdProfile.data()
  assert(
    !('temporaryPassword' in createdData),
    'Temporary password was stored.',
  )
  assert(!('password' in createdData), 'Password was stored.')
  assert(!('passwordHash' in createdData), 'Password hash was stored.')

  await expectCallableAlreadyExists(
    admin.functions,
    'createManagedUserCallable',
    {
      displayName: 'Duplicate Synthetic Doctor',
      email: created.email,
      role: 'doctor',
      temporaryPassword: `Temp${randomUUID()}Aa1`,
    },
  )

  const updated = await call(
    admin.functions,
    'updateManagedUserProfileCallable',
    {
      uid: created.uid,
      displayName: 'Synthetic Phase Four Nurse',
    },
  )
  assert(
    updated.displayName === 'Synthetic Phase Four Nurse',
    'Display name update did not persist.',
  )

  const roleChanged = await call(
    admin.functions,
    'changeManagedUserRoleCallable',
    {
      uid: created.uid,
      role: 'nurse',
    },
  )
  assert(roleChanged.role === 'nurse', 'Role change did not persist.')
  const roleChangedRecord = await adminAuth.getUser(created.uid)
  assert(
    roleChangedRecord.customClaims?.role === 'nurse',
    'Role claim did not update.',
  )

  const inactive = await call(admin.functions, 'setManagedUserStatusCallable', {
    uid: created.uid,
    status: 'inactive',
  })
  assert(inactive.status === 'inactive', 'Inactive status did not persist.')
  const inactiveRecord = await adminAuth.getUser(created.uid)
  assert(inactiveRecord.disabled === true, 'Auth user was not disabled.')
  assert(
    inactiveRecord.customClaims?.active === false,
    'Active claim was not cleared.',
  )

  const reactivated = await call(
    admin.functions,
    'setManagedUserStatusCallable',
    {
      uid: created.uid,
      status: 'active',
    },
  )
  assert(reactivated.status === 'active', 'Reactivation did not persist.')

  await expectCallablePrecondition(
    admin.functions,
    'setManagedUserStatusCallable',
    { uid: admin.seedUser.uid, status: 'inactive' },
  )
  await expectCallablePrecondition(
    admin.functions,
    'changeManagedUserRoleCallable',
    { uid: admin.seedUser.uid, role: 'doctor' },
  )

  const protectedAdmin = await call(
    admin.functions,
    'createManagedUserCallable',
    {
      displayName: 'Synthetic Protected Administrator',
      email: `phase4.last-admin.${Date.now()}@smart-hospital.local`,
      role: 'admin',
      temporaryPassword: `Temp${randomUUID()}Aa1`,
    },
  )
  await db.collection('users').doc(admin.seedUser.uid).update({
    status: 'inactive',
  })
  await expectCallablePrecondition(
    admin.functions,
    'setManagedUserStatusCallable',
    { uid: protectedAdmin.uid, status: 'inactive' },
  )
  await expectCallablePrecondition(
    admin.functions,
    'changeManagedUserRoleCallable',
    { uid: protectedAdmin.uid, role: 'doctor' },
  )
  await db.collection('users').doc(admin.seedUser.uid).update({
    status: 'active',
  })

  await expectCallableDenied(doctor.functions, 'listManagedUsersCallable', {
    search: '',
    role: 'all',
    status: 'all',
    page: 1,
    pageSize: 10,
  })
  await expectCallableDenied(nurse.functions, 'createManagedUserCallable', {
    displayName: 'Unauthorized Synthetic User',
    email: `blocked.${Date.now()}@smart-hospital.local`,
    role: 'nurse',
    temporaryPassword: `Temp${randomUUID()}Aa1`,
  })

  const auditSnapshot = await db.collection('auditLogs').get()
  assert(auditSnapshot.size >= 5, 'Expected user-management audit logs.')
  for (const auditDoc of auditSnapshot.docs) {
    const audit = auditDoc.data()
    assert(audit.actorUid === admin.seedUser.uid, 'Audit actor uid mismatch.')
    assert(audit.targetType === 'user', 'Audit target type mismatch.')
    assert(audit.success === true, 'Audit success flag missing.')
    assert(!('password' in audit), 'Audit log stored a password.')
    assert(
      !('temporaryPassword' in audit),
      'Audit log stored a temporary password.',
    )
    assert(!('token' in audit), 'Audit log stored a token.')
  }

  console.log('Phase 4 user-management emulator integration checks passed.')
}

run().catch((error) => {
  console.error(error instanceof Error ? error.message : String(error))
  process.exitCode = 1
})
