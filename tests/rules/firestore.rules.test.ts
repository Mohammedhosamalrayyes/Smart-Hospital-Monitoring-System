import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import {
  assertSucceeds,
  assertFails,
  initializeTestEnvironment,
  type RulesTestEnvironment,
} from '@firebase/rules-unit-testing'
import {
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  collection,
  query,
  where,
} from 'firebase/firestore'
import { afterAll, beforeAll, beforeEach, describe, it } from 'vitest'

let testEnv: RulesTestEnvironment

beforeAll(async () => {
  testEnv = await initializeTestEnvironment({
    projectId: 'demo-smart-hospital-gaza',
    firestore: {
      rules: readFileSync(resolve('firestore.rules'), 'utf8'),
      host: '127.0.0.1',
      port: 8080,
    },
  })
}, 30_000)

afterAll(async () => {
  await testEnv?.cleanup()
})

beforeEach(async () => {
  await testEnv.clearFirestore()
  await testEnv.withSecurityRulesDisabled(async (context) => {
    const db = context.firestore()

    await Promise.all([
      setDoc(doc(db, 'users', 'admin-uid'), {
        uid: 'admin-uid',
        email: 'admin.local@smart-hospital.local',
        displayName: 'Synthetic Admin',
        role: 'admin',
        status: 'active',
        schemaVersion: 1,
      }),
      setDoc(doc(db, 'users', 'doctor-uid'), {
        uid: 'doctor-uid',
        email: 'doctor.local@smart-hospital.local',
        displayName: 'Synthetic Doctor',
        role: 'doctor',
        status: 'active',
        schemaVersion: 1,
      }),
      setDoc(doc(db, 'patients', 'synthetic-patient-1'), {
        syntheticPatientCode: 'SYN-TEST-1001',
        displayName: 'Synthetic Test Patient',
        isSynthetic: true,
        status: 'stable',
        schemaVersion: 1,
      }),
      setDoc(doc(db, 'vitalSigns', 'reading-1'), {
        patientId: 'synthetic-patient-1',
        patientNumber: 'SYN-TEST-1001',
        isSynthetic: true,
        readingStatus: 'valid',
        heartRateBpm: 72,
      }),
      setDoc(doc(db, 'patientVitalSummaries', 'synthetic-patient-1'), {
        patientId: 'synthetic-patient-1',
        patientNumber: 'SYN-TEST-1001',
        latestReadingId: 'reading-1',
        isSynthetic: true,
      }),
      setDoc(doc(db, 'alerts', 'alert-1'), {
        patientId: 'synthetic-patient-1',
        patientNumber: 'SYN-TEST-1001',
        isSynthetic: true,
        status: 'new',
      }),
      setDoc(doc(db, 'simulationSessions', 'session-1'), {
        patientId: 'synthetic-patient-1',
        patientNumber: 'SYN-TEST-1001',
        isSynthetic: true,
        status: 'running',
      }),
      setDoc(
        doc(db, 'simulationSessions', 'session-1', 'processedTicks', '1'),
        { isSynthetic: true },
      ),
    ])
  })
})

const activeAdmin = { role: 'admin', active: true }
const activeDoctor = { role: 'doctor', active: true }
const activeNurse = { role: 'nurse', active: true }
const inactiveAdmin = { role: 'admin', active: false }

describe('Firestore security rules', () => {
  it('denies unauthenticated reads', async () => {
    const db = testEnv.unauthenticatedContext().firestore()

    await assertFails(getDoc(doc(db, 'patients', 'synthetic-patient-1')))
  })

  it('denies unauthenticated writes', async () => {
    const db = testEnv.unauthenticatedContext().firestore()

    await assertFails(
      setDoc(doc(db, 'patients', 'synthetic-patient-1'), {
        synthetic: true,
      }),
    )
  })

  it('allows active users to read their own profile', async () => {
    const db = testEnv
      .authenticatedContext('doctor-uid', activeDoctor)
      .firestore()

    await assertSucceeds(getDoc(doc(db, 'users', 'doctor-uid')))
  })

  it('allows active admins to read and list user profiles', async () => {
    const db = testEnv
      .authenticatedContext('admin-uid', activeAdmin)
      .firestore()

    await assertSucceeds(getDoc(doc(db, 'users', 'doctor-uid')))
    await assertSucceeds(getDocs(collection(db, 'users')))
  })

  it('blocks doctor and nurse access to other user profiles', async () => {
    const doctorDb = testEnv
      .authenticatedContext('doctor-uid', activeDoctor)
      .firestore()
    const nurseDb = testEnv
      .authenticatedContext('nurse-uid', activeNurse)
      .firestore()

    await assertFails(getDoc(doc(doctorDb, 'users', 'admin-uid')))
    await assertFails(getDoc(doc(nurseDb, 'users', 'doctor-uid')))
  })

  it('blocks inactive and invalid-claim users', async () => {
    const inactiveDb = testEnv
      .authenticatedContext('admin-uid', inactiveAdmin)
      .firestore()
    const invalidDb = testEnv
      .authenticatedContext('manager-uid', { role: 'manager', active: true })
      .firestore()

    await assertFails(getDoc(doc(inactiveDb, 'users', 'admin-uid')))
    await assertFails(getDoc(doc(invalidDb, 'users', 'admin-uid')))
  })

  it('blocks all client-side profile writes', async () => {
    const adminDb = testEnv
      .authenticatedContext('admin-uid', activeAdmin)
      .firestore()

    await assertFails(
      setDoc(doc(adminDb, 'users', 'new-user'), {
        uid: 'new-user',
        role: 'nurse',
        status: 'active',
      }),
    )
    await assertFails(
      updateDoc(doc(adminDb, 'users', 'doctor-uid'), {
        status: 'inactive',
      }),
    )
    await assertFails(deleteDoc(doc(adminDb, 'users', 'doctor-uid')))
  })

  it('blocks all client-side audit log access', async () => {
    const adminDb = testEnv
      .authenticatedContext('admin-uid', activeAdmin)
      .firestore()

    await assertFails(getDocs(collection(adminDb, 'auditLogs')))
    await assertFails(
      setDoc(doc(adminDb, 'auditLogs', 'client-write'), {
        action: 'user_created',
      }),
    )
  })

  it('allows active staff to read synthetic patients but blocks all patient writes', async () => {
    const doctorDb = testEnv
      .authenticatedContext('doctor-uid', activeDoctor)
      .firestore()
    const nurseDb = testEnv
      .authenticatedContext('nurse-uid', activeNurse)
      .firestore()

    await assertSucceeds(
      getDoc(doc(doctorDb, 'patients', 'synthetic-patient-1')),
    )
    await assertSucceeds(
      getDocs(
        query(
          collection(nurseDb, 'patients'),
          where('isSynthetic', '==', true),
        ),
      ),
    )
    await assertFails(
      setDoc(doc(nurseDb, 'patients', 'client-patient'), {
        syntheticPatientCode: 'SYN-CLIENT-1001',
        isSynthetic: true,
      }),
    )
    await assertFails(
      updateDoc(doc(doctorDb, 'patients', 'synthetic-patient-1'), {
        status: 'critical',
      }),
    )
  })

  it('allows active staff to read synthetic vital data but blocks all direct writes', async () => {
    const nurseDb = testEnv
      .authenticatedContext('nurse-uid', activeNurse)
      .firestore()
    const inactiveDb = testEnv
      .authenticatedContext('admin-uid', inactiveAdmin)
      .firestore()

    await assertSucceeds(getDoc(doc(nurseDb, 'vitalSigns', 'reading-1')))
    await assertSucceeds(
      getDoc(doc(nurseDb, 'patientVitalSummaries', 'synthetic-patient-1')),
    )
    await assertFails(getDoc(doc(inactiveDb, 'vitalSigns', 'reading-1')))
    await assertFails(
      setDoc(doc(nurseDb, 'vitalSigns', 'client-reading'), {
        isSynthetic: true,
      }),
    )
    await assertFails(
      updateDoc(doc(nurseDb, 'vitalSigns', 'reading-1'), {
        readingStatus: 'voided',
      }),
    )
    await assertFails(
      deleteDoc(doc(nurseDb, 'patientVitalSummaries', 'synthetic-patient-1')),
    )
  })

  it('allows active staff to read alerts but blocks all client lifecycle writes', async () => {
    const doctorDb = testEnv
      .authenticatedContext('doctor-uid', activeDoctor)
      .firestore()
    const nurseDb = testEnv
      .authenticatedContext('nurse-uid', activeNurse)
      .firestore()

    await assertSucceeds(getDoc(doc(doctorDb, 'alerts', 'alert-1')))
    await assertFails(
      setDoc(doc(nurseDb, 'alerts', 'client-alert'), { isSynthetic: true }),
    )
    await assertFails(
      updateDoc(doc(nurseDb, 'alerts', 'alert-1'), { status: 'resolved' }),
    )
    await assertFails(deleteDoc(doc(doctorDb, 'alerts', 'alert-1')))
  })

  it('allows active staff to read synthetic simulation sessions and blocks session/tick writes', async () => {
    const doctorDb = testEnv
      .authenticatedContext('doctor-uid', activeDoctor)
      .firestore()
    const nurseDb = testEnv
      .authenticatedContext('nurse-uid', activeNurse)
      .firestore()
    const inactiveDb = testEnv
      .authenticatedContext('admin-uid', inactiveAdmin)
      .firestore()
    await assertSucceeds(
      getDoc(doc(doctorDb, 'simulationSessions', 'session-1')),
    )
    await assertSucceeds(
      getDoc(doc(nurseDb, 'simulationSessions', 'session-1')),
    )
    await assertFails(
      getDoc(doc(inactiveDb, 'simulationSessions', 'session-1')),
    )
    await assertFails(
      setDoc(doc(nurseDb, 'simulationSessions', 'client'), {
        isSynthetic: true,
      }),
    )
    await assertFails(
      updateDoc(doc(nurseDb, 'simulationSessions', 'session-1'), {
        status: 'stopped',
      }),
    )
    await assertFails(
      deleteDoc(doc(doctorDb, 'simulationSessions', 'session-1')),
    )
    await assertFails(
      getDoc(
        doc(doctorDb, 'simulationSessions', 'session-1', 'processedTicks', '1'),
      ),
    )
  })
})
