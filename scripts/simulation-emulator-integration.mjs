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
const projectId = 'demo-smart-hospital-gaza',
  password = `Phase8${randomUUID()}Aa1`,
  assert = (v, m) => {
    if (!v) throw new Error(m)
  }
function client(name) {
  const app = initializeApp(
    {
      apiKey: 'demo-api-key',
      authDomain: `${projectId}.firebaseapp.com`,
      projectId,
      appId: `p8-${name}`,
    },
    `p8-${name}-${randomUUID()}`,
  )
  const auth = getAuth(app),
    functions = getFunctions(app)
  connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true })
  connectFunctionsEmulator(functions, '127.0.0.1', 5001)
  return { auth, functions }
}
const call = (f, n, d) => httpsCallable(f, n)(d).then((r) => r.data)
async function run() {
  const seed = await seedAuthEmulator({ projectId, demoPassword: password })
  const login = async (key) => {
    const u = seed.users.find((x) => x.key === key),
      c = client(key)
    await signInWithEmailAndPassword(c.auth, u.email, password)
    return c
  }
  const nurse = await login('nurse'),
    doctor = await login('doctor')
  const patient = await call(nurse.functions, 'createManagedPatientCallable', {
    syntheticPatientCode: `SYN-P8-${Date.now()}`,
    displayName: 'Synthetic Phase Eight Patient',
    ageBand: 'adult',
    ward: 'General Ward',
    bedNumber: 'E-08',
    status: 'admitted',
    assignedDoctorUid: null,
    assignedNurseUid: null,
    diagnosisSummary: 'Synthetic simulation scenario.',
  })
  const session = await call(nurse.functions, 'startSimulationCallable', {
    patientId: patient.id,
    mode: 'low_oxygen',
    intervalSeconds: 5,
    maximumTicks: 1,
  })
  const tick = {
    sessionId: session.id,
    expectedTickNumber: 1,
    idempotencyKey: `${session.id}-1`,
  }
  const first = await call(
    nurse.functions,
    'generateSimulationTickCallable',
    tick,
  )
  const retry = await call(
    nurse.functions,
    'generateSimulationTickCallable',
    tick,
  )
  assert(
    first.status === 'completed' && retry.duplicate === true,
    'Tick must complete and retry must be idempotent.',
  )
  try {
    await call(doctor.functions, 'startSimulationCallable', {
      patientId: patient.id,
      mode: 'normal',
      intervalSeconds: 5,
      maximumTicks: 1,
    })
    throw new Error('Doctor start unexpectedly succeeded.')
  } catch (error) {
    assert(
      error?.code === 'functions/permission-denied',
      'Doctor start must be denied.',
    )
  }
  console.log('Phase 8 simulation emulator integration checks passed.')
}
run().catch((e) => {
  console.error(e instanceof Error ? e.message : String(e))
  process.exitCode = 1
})
