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
  password = `P9${randomUUID()}Aa1`,
  assert = (v, m) => {
    if (!v) throw new Error(m)
  }
const client = (name) => {
  const app = initializeApp(
    {
      apiKey: 'demo-api-key',
      authDomain: `${projectId}.firebaseapp.com`,
      projectId,
      appId: `p9-${name}`,
    },
    `p9-${name}-${randomUUID()}`,
  )
  const auth = getAuth(app),
    functions = getFunctions(app)
  connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true })
  connectFunctionsEmulator(functions, '127.0.0.1', 5001)
  return { auth, functions }
}
async function run() {
  const seed = await seedAuthEmulator({ projectId, demoPassword: password })
  const login = async (k) => {
    const c = client(k),
      u = seed.users.find((x) => x.key === k)
    await signInWithEmailAndPassword(c.auth, u.email, password)
    return c
  }
  const admin = await login('admin'),
    doctor = await login('doctor')
  const call = (f, n) =>
    httpsCallable(f, n)({ range: '24h' }).then((x) => x.data)
  const a = await call(admin.functions, 'getDashboardOverviewCallable'),
    d = await call(doctor.functions, 'getDashboardOverviewCallable')
  assert('users' in a, 'Admin must receive user metrics.')
  assert(!('users' in d), 'Doctor must not receive user metrics.')
  console.log('Phase 9 dashboard emulator integration checks passed.')
}
run().catch((e) => {
  console.error(e instanceof Error ? e.message : String(e))
  process.exitCode = 1
})
