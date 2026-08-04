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
const password = `Phase7${randomUUID()}Aa1`
const assert = (condition, message) => {
  if (!condition) throw new Error(message)
}
function client(name) {
  const app = initializeApp(
    {
      apiKey: 'demo-api-key',
      authDomain: `${projectId}.firebaseapp.com`,
      projectId,
      appId: `phase7-${name}`,
    },
    `phase7-${name}-${randomUUID()}`,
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
    const account = seed.users.find((user) => user.key === key)
    const app = client(key)
    await signInWithEmailAndPassword(app.auth, account.email, password)
    return app
  }
  const admin = await signIn('admin')
  const doctor = await signIn('doctor')
  const nurse = await signIn('nurse')
  const patient = await call(admin.functions, 'createManagedPatientCallable', {
    syntheticPatientCode: `SYN-PHASE7-${Date.now()}`,
    displayName: 'Synthetic Phase Seven Patient',
    ageBand: 'adult',
    ward: 'General Ward',
    bedNumber: 'D-07',
    status: 'admitted',
    assignedDoctorUid: null,
    assignedNurseUid: null,
    diagnosisSummary: 'Synthetic monitoring scenario.',
  })
  await call(nurse.functions, 'recordVitalSignsCallable', {
    patientId: patient.id,
    heartRateBpm: 72,
    temperatureC: 36.8,
    oxygenSaturationPct: 98,
    systolicBloodPressureMmHg: 120,
    diastolicBloodPressureMmHg: 80,
  })
  let listed = await call(admin.functions, 'listAlertsCallable', {
    patientId: patient.id,
    page: 1,
    pageSize: 20,
  })
  assert(listed.total === 0, 'Normal reading must not create an alert.')
  const critical = await call(nurse.functions, 'recordVitalSignsCallable', {
    patientId: patient.id,
    heartRateBpm: 130,
    temperatureC: 36.8,
    oxygenSaturationPct: 88,
    systolicBloodPressureMmHg: 185,
    diastolicBloodPressureMmHg: 80,
  })
  listed = await call(admin.functions, 'listAlertsCallable', {
    patientId: patient.id,
    page: 1,
    pageSize: 20,
  })
  assert(
    listed.total === 3,
    'One multi-match reading should create three independent alerts.',
  )
  const oxygen = listed.alerts.find((alert) => alert.ruleCode === 'LOW_OXYGEN')
  assert(
    oxygen?.id === `${critical.id}_LOW_OXYGEN`,
    'Alert IDs must be deterministic.',
  )
  await call(nurse.functions, 'acknowledgeAlertCallable', { id: oxygen.id })
  await denied(nurse.functions, 'resolveAlertCallable', {
    id: oxygen.id,
    resolutionNote: 'Synthetic note.',
  })
  await call(doctor.functions, 'resolveAlertCallable', {
    id: oxygen.id,
    resolutionNote: 'Synthetic resolution.',
  })
  await call(doctor.functions, 'resolveAlertCallable', {
    id: oxygen.id,
    resolutionNote: 'Ignored retry.',
  })
  const adminApp = getApps()[0] ?? initializeAdminApp({ projectId })
  const stored = await getFirestore(adminApp)
    .collection('alerts')
    .doc(oxygen.id)
    .get()
  assert(
    stored.data()?.status === 'resolved',
    'Doctor should resolve the alert idempotently.',
  )
  const audit = await getFirestore(adminApp)
    .collection('auditLogs')
    .where('targetId', '==', oxygen.id)
    .get()
  assert(
    audit.docs.some((document) => document.data().action === 'alert_resolved'),
    'Alert lifecycle audit metadata is required.',
  )
  for (const document of audit.docs)
    assert(
      !('resolutionNote' in document.data()) &&
        !('heartRateBpm' in document.data()),
      'Audit logs must contain safe metadata only.',
    )
  console.log('Phase 7 alert emulator integration checks passed.')
}
run().catch((error) => {
  console.error(error instanceof Error ? error.message : String(error))
  process.exitCode = 1
})
