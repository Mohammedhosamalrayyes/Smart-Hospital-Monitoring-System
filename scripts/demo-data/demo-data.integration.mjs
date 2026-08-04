import { getApps, initializeApp } from 'firebase-admin/app'
import { getFirestore } from 'firebase-admin/firestore'
import {
  prepareDemoData,
  resetDemoData,
  seedDemoData,
  verifyDemoData,
} from './demo-data.mjs'
import { DEMO_PROJECT_ID, DEMO_SEED_TAG } from './demo-data-config.mjs'

const assert = (condition, message) => {
  if (!condition) throw new Error(message)
}

process.env.GCLOUD_PROJECT = DEMO_PROJECT_ID
process.env.GOOGLE_CLOUD_PROJECT = DEMO_PROJECT_ID
process.env.FIREBASE_AUTH_EMULATOR_HOST = '127.0.0.1:9099'
process.env.FIRESTORE_EMULATOR_HOST = '127.0.0.1:8080'
process.env.FUNCTIONS_EMULATOR_HOST = '127.0.0.1:5001'

const app = getApps()[0] ?? initializeApp({ projectId: DEMO_PROJECT_ID })
const db = getFirestore(app)
await db.collection('patients').doc('untagged-demo-safety-record').set({
  id: 'untagged-demo-safety-record',
  isSynthetic: true,
  status: 'stable',
  sentinel: 'preserve',
})

const first = await prepareDemoData()
const second = await seedDemoData()
const verified = await verifyDemoData()
assert(
  first.counts.vitalSigns === second.counts.vitalSigns,
  'Reseeding must not duplicate vital readings.',
)
assert(
  verified.alerts >= 45,
  'Demo alerts must support presentation workflows.',
)
const reset = await resetDemoData()
assert(
  reset.removed.patients === 24,
  'Selective reset must remove tagged patients.',
)
assert(
  (await db.collection('patients').doc('untagged-demo-safety-record').get())
    .exists,
  'Selective reset must preserve untagged synthetic records.',
)
await db.collection('patients').doc('untagged-demo-safety-record').delete()
console.log('Demo data emulator integration checks passed.')
