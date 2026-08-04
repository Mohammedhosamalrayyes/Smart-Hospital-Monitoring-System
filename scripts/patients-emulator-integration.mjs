import {
  initializeApp as initializeAdminApp,
  getApps,
} from 'firebase-admin/app'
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
const password = `Phase5${randomUUID()}Aa1`
const assert = (condition, message) => {
  if (!condition) throw new Error(message)
}
const adminApp = () => getApps()[0] ?? initializeAdminApp({ projectId })
const patientInput = (suffix) => ({
  syntheticPatientCode: `SYN-PHASE5-${suffix}`,
  displayName: 'Synthetic Phase Five Patient',
  ageBand: 'adult',
  ward: 'General Ward',
  bedNumber: 'B-05',
  status: 'admitted',
  assignedDoctorUid: null,
  assignedNurseUid: null,
  diagnosisSummary: 'Synthetic monitoring scenario.',
})
function client(name) {
  const app = initializeApp(
    {
      apiKey: 'demo-api-key',
      authDomain: `${projectId}.firebaseapp.com`,
      projectId,
      appId: `phase5-${name}`,
    },
    `phase5-${name}-${randomUUID()}`,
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
  assert(
    created.id && created.isSynthetic !== false,
    'Nurse should create a synthetic patient.',
  )
  const listed = await call(admin.functions, 'listManagedPatientsCallable', {
    search: 'phase five',
    status: 'all',
    ward: '',
    page: 1,
    pageSize: 10,
  })
  assert(
    listed.patients.some((patient) => patient.id === created.id),
    'Admin should list the created patient.',
  )
  await denied(
    doctor.functions,
    'createManagedPatientCallable',
    patientInput(`${Date.now()}-D`),
  )
  const doctorUpdated = await call(
    doctor.functions,
    'updateManagedPatientCallable',
    {
      id: created.id,
      ...patientInput('UPDATED'),
      syntheticPatientCode: created.syntheticPatientCode,
      status: 'stable',
      diagnosisSummary: 'Synthetic doctor-reviewed scenario.',
    },
  )
  assert(
    doctorUpdated.status === 'stable',
    'Doctor should update patient status.',
  )
  await denied(nurse.functions, 'archiveManagedPatientCallable', {
    id: created.id,
  })
  const archived = await call(
    admin.functions,
    'archiveManagedPatientCallable',
    { id: created.id },
  )
  assert(archived.status === 'archived', 'Admin should archive a patient.')
  const restored = await call(
    admin.functions,
    'restoreManagedPatientCallable',
    { id: created.id },
  )
  assert(restored.status === 'admitted', 'Admin should restore a patient.')
  const audit = await getFirestore(adminApp())
    .collection('auditLogs')
    .where('targetId', '==', created.id)
    .get()
  assert(audit.size >= 3, 'Patient operations should create audit records.')
  for (const document of audit.docs) {
    const data = document.data()
    assert(
      !('diagnosisSummary' in data),
      'Audit logs must not store patient summaries.',
    )
    assert(data.targetType === 'patient', 'Audit target type must be patient.')
  }
  console.log('Phase 5 patient-management emulator integration checks passed.')
}
run().catch((error) => {
  console.error(error instanceof Error ? error.message : String(error))
  process.exitCode = 1
})
