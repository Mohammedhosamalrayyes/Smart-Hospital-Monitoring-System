import { randomUUID } from 'node:crypto'
import {
  getApps,
  initializeApp as initializeAdminApp,
} from 'firebase-admin/app'
import { getFirestore } from 'firebase-admin/firestore'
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
const password = `Phase6${randomUUID()}Aa1`
const assert = (condition, message) => {
  if (!condition) throw new Error(message)
}
const adminApp = () => getApps()[0] ?? initializeAdminApp({ projectId })
const patientInput = (suffix) => ({
  syntheticPatientCode: `SYN-PHASE6-${suffix}`,
  displayName: 'Synthetic Phase Six Patient',
  ageBand: 'adult',
  ward: 'General Ward',
  bedNumber: 'C-06',
  status: 'admitted',
  assignedDoctorUid: null,
  assignedNurseUid: null,
  diagnosisSummary: 'Synthetic monitoring scenario.',
})
const vitalInput = (patientId, overrides = {}) => ({
  patientId,
  heartRateBpm: 72,
  temperatureC: 36.8,
  oxygenSaturationPct: 98,
  systolicBloodPressureMmHg: 120,
  diastolicBloodPressureMmHg: 80,
  ...overrides,
})
function client(name) {
  const app = initializeApp(
    {
      apiKey: 'demo-api-key',
      authDomain: `${projectId}.firebaseapp.com`,
      projectId,
      appId: `phase6-${name}`,
    },
    `phase6-${name}-${randomUUID()}`,
  )
  const auth = getAuth(app)
  const functions = getFunctions(app)
  connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true })
  connectFunctionsEmulator(functions, '127.0.0.1', 5001)
  return { auth, functions }
}
const call = (functions, name, data) =>
  httpsCallable(functions, name)(data).then((result) => result.data)
async function denied(functions, name, data) {
  try {
    await call(functions, name, data)
  } catch (error) {
    assert(
      error?.code === 'functions/permission-denied',
      `${name} should be denied.`,
    )
    return
  }
  throw new Error(`${name} unexpectedly succeeded.`)
}
async function run() {
  process.env.GCLOUD_PROJECT = projectId
  process.env.GOOGLE_CLOUD_PROJECT = projectId
  const seed = await seedAuthEmulator({ projectId, demoPassword: password })
  const signIn = async (key) => {
    const seeded = seed.users.find((user) => user.key === key)
    const app = client(key)
    await signInWithEmailAndPassword(app.auth, seeded.email, password)
    return app
  }
  const admin = await signIn('admin')
  const doctor = await signIn('doctor')
  const nurse = await signIn('nurse')
  const created = await call(
    nurse.functions,
    'createManagedPatientCallable',
    patientInput(Date.now()),
  )
  const first = await call(
    nurse.functions,
    'recordVitalSignsCallable',
    vitalInput(created.id),
  )
  assert(first.id, 'Nurse should record a vital-sign reading.')
  await denied(
    doctor.functions,
    'recordVitalSignsCallable',
    vitalInput(created.id),
  )
  const latest = await call(doctor.functions, 'getLatestVitalSignsCallable', {
    patientId: created.id,
  })
  assert(
    latest.latestReadingId === first.id,
    'Doctor should read the latest summary.',
  )
  const second = await call(
    admin.functions,
    'recordVitalSignsCallable',
    vitalInput(created.id, { heartRateBpm: 80 }),
  )
  await denied(nurse.functions, 'voidVitalSignReadingCallable', {
    id: second.id,
    reason: 'Synthetic correction.',
  })
  await call(admin.functions, 'voidVitalSignReadingCallable', {
    id: second.id,
    reason: 'Synthetic correction.',
  })
  const recalculated = await call(
    admin.functions,
    'getLatestVitalSignsCallable',
    { patientId: created.id },
  )
  assert(
    recalculated.latestReadingId === first.id,
    'Voiding the latest reading should recalculate the summary.',
  )
  const reading = await getFirestore(adminApp())
    .collection('vitalSigns')
    .doc(first.id)
    .get()
  assert(
    reading.data()?.readingStatus === 'valid',
    'Recorded measurements remain immutable.',
  )
  const audit = await getFirestore(adminApp())
    .collection('auditLogs')
    .where('targetId', '==', second.id)
    .get()
  assert(
    audit.docs.some(
      (document) => document.data().action === 'vital_sign_voided',
    ),
    'Vital void should create audit metadata.',
  )
  for (const document of audit.docs)
    assert(
      !('note' in document.data()) && !('heartRateBpm' in document.data()),
      'Audit metadata must exclude measurements and notes.',
    )
  console.log('Phase 6 vital-sign emulator integration checks passed.')
}
run().catch((error) => {
  console.error(error instanceof Error ? error.message : String(error))
  process.exitCode = 1
})
