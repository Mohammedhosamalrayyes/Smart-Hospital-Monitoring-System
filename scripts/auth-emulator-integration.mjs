import { randomUUID } from 'node:crypto'
import { initializeApp } from 'firebase/app'
import {
  connectAuthEmulator,
  getAuth,
  signInWithEmailAndPassword,
  signOut,
} from 'firebase/auth'
import {
  connectFirestoreEmulator,
  doc,
  getDoc,
  getFirestore,
} from 'firebase/firestore'
import {
  connectFunctionsEmulator,
  getFunctions,
  httpsCallable,
} from 'firebase/functions'
import { seedAuthEmulator } from './seed-auth-emulator.mjs'

const projectId = 'demo-smart-hospital-gaza'
const demoPassword = `${randomUUID()}Aa1!`

const app = initializeApp({
  apiKey: 'demo-api-key',
  authDomain: `${projectId}.firebaseapp.com`,
  projectId,
  storageBucket: `${projectId}.appspot.com`,
  appId: 'demo-app-id',
  messagingSenderId: 'demo-local-sender-id',
})

const auth = getAuth(app)
const db = getFirestore(app)
const functions = getFunctions(app, 'us-central1')

connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true })
connectFirestoreEmulator(db, '127.0.0.1', 8080)
connectFunctionsEmulator(functions, '127.0.0.1', 5001)

function assert(condition, message) {
  if (!condition) {
    throw new Error(message)
  }
}

async function signInSeededUser(email) {
  const credential = await signInWithEmailAndPassword(auth, email, demoPassword)
  const token = await credential.user.getIdTokenResult(true)

  return { credential, token }
}

async function expectFirestoreDenied(readPromise, message) {
  try {
    await readPromise
  } catch {
    return
  }

  throw new Error(message)
}

async function run() {
  const seed = await seedAuthEmulator({ projectId, demoPassword })
  const admin = seed.users.find((user) => user.key === 'admin')
  const doctor = seed.users.find((user) => user.key === 'doctor')
  const nurse = seed.users.find((user) => user.key === 'nurse')
  const inactive = seed.users.find((user) => user.key === 'inactive')

  assert(admin && doctor && nurse && inactive, 'Seeded users are incomplete.')

  const adminSession = await signInSeededUser(admin.email)
  assert(
    adminSession.token.claims.role === 'admin',
    'Admin role claim missing.',
  )
  assert(
    adminSession.token.claims.active === true,
    'Admin active claim missing.',
  )

  const accessContext = await httpsCallable(functions, 'getMyAccessContext')()
  assert(accessContext.data.uid === admin.uid, 'Callable context uid mismatch.')
  assert(accessContext.data.role === 'admin', 'Callable context role mismatch.')
  assert(
    accessContext.data.active === true,
    'Callable context active mismatch.',
  )
  assert(!('email' in accessContext.data), 'Callable leaked email field.')

  await getDoc(doc(db, 'users', admin.uid))
  await getDoc(doc(db, 'users', doctor.uid))
  await signOut(auth)

  const doctorSession = await signInSeededUser(doctor.email)
  assert(
    doctorSession.token.claims.role === 'doctor',
    'Doctor role claim missing.',
  )
  await getDoc(doc(db, 'users', doctor.uid))
  await expectFirestoreDenied(
    getDoc(doc(db, 'users', admin.uid)),
    'Doctor read another user profile.',
  )
  await signOut(auth)

  const nurseSession = await signInSeededUser(nurse.email)
  assert(
    nurseSession.token.claims.role === 'nurse',
    'Nurse role claim missing.',
  )
  await signOut(auth)

  const inactiveSession = await signInSeededUser(inactive.email)
  assert(
    inactiveSession.token.claims.active === false,
    'Inactive active=false claim missing.',
  )
  await expectFirestoreDenied(
    getDoc(doc(db, 'users', inactive.uid)),
    'Inactive user read their profile.',
  )
  await signOut(auth)

  console.log('Auth emulator integration verified.')
}

run().catch((error) => {
  console.error(error instanceof Error ? error.message : String(error))
  process.exitCode = 1
})
