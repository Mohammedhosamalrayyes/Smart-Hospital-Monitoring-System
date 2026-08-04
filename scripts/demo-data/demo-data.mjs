import net from 'node:net'
import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { getApps, initializeApp } from 'firebase-admin/app'
import { getAuth } from 'firebase-admin/auth'
import { Timestamp, getFirestore } from 'firebase-admin/firestore'
import {
  DEMO_PROJECT_ID,
  DEMO_SEED_TAG,
  DEMO_SEED_VERSION,
  demoPatients,
  demoUsers,
  simulationModes,
} from './demo-data-config.mjs'

const collectionNames = [
  'users',
  'patients',
  'vitalSigns',
  'patientVitalSummaries',
  'alerts',
  'simulationSessions',
  'auditLogs',
]

const localHost = (value) =>
  typeof value === 'string' && /^(127\.0\.0\.1|localhost)(:\d+)?$/i.test(value)

const assert = (condition, message) => {
  if (!condition) throw new Error(message)
}

async function portOpen(port) {
  return new Promise((resolve) => {
    const socket = net.createConnection({ host: '127.0.0.1', port })
    const done = (result) => {
      socket.destroy()
      resolve(result)
    }
    socket.setTimeout(1_500)
    socket.once('connect', () => done(true))
    socket.once('timeout', () => done(false))
    socket.once('error', () => done(false))
  })
}

export async function assertDemoEmulators({ requireFunctions = false } = {}) {
  const projectId =
    process.env.GCLOUD_PROJECT ??
    process.env.GOOGLE_CLOUD_PROJECT ??
    DEMO_PROJECT_ID
  assert(projectId === DEMO_PROJECT_ID, 'Demo data refuses non-demo projects.')
  assert(
    !process.env.GOOGLE_APPLICATION_CREDENTIALS,
    'Demo data refuses active application credentials.',
  )
  if (process.env.FIREBASE_CONFIG) {
    const config = JSON.parse(process.env.FIREBASE_CONFIG)
    assert(
      !config.projectId || config.projectId === DEMO_PROJECT_ID,
      'Demo data refuses a non-demo Firebase configuration.',
    )
  }
  const authHost = process.env.FIREBASE_AUTH_EMULATOR_HOST ?? '127.0.0.1:9099'
  const firestoreHost = process.env.FIRESTORE_EMULATOR_HOST ?? '127.0.0.1:8080'
  assert(localHost(authHost), 'Authentication Emulator must be local.')
  assert(localHost(firestoreHost), 'Firestore Emulator must be local.')
  assert(
    await portOpen(9099),
    'Authentication Emulator is not running locally.',
  )
  assert(await portOpen(8080), 'Firestore Emulator is not running locally.')
  if (requireFunctions) {
    const functionsHost =
      process.env.FUNCTIONS_EMULATOR_HOST ?? '127.0.0.1:5001'
    assert(localHost(functionsHost), 'Functions Emulator must be local.')
    assert(await portOpen(5001), 'Functions Emulator is not running locally.')
  }
  process.env.GCLOUD_PROJECT = DEMO_PROJECT_ID
  process.env.GOOGLE_CLOUD_PROJECT = DEMO_PROJECT_ID
  process.env.FIREBASE_AUTH_EMULATOR_HOST = authHost
  process.env.FIRESTORE_EMULATOR_HOST = firestoreHost
  return { projectId: DEMO_PROJECT_ID, authHost, firestoreHost }
}

function app() {
  return getApps()[0] ?? initializeApp({ projectId: DEMO_PROJECT_ID })
}

function seededDate(anchor, daysAgo, hoursOffset) {
  return new Date(anchor - daysAgo * 86_400_000 - hoursOffset * 3_600_000)
}

function number(seed, min, max) {
  const value = Math.sin(seed * 12.9898 + 78.233) * 43758.5453
  return min + (value - Math.floor(value)) * (max - min)
}

function measurements(patient, index, isRecent) {
  const seed = patient.syntheticPatientCode.length * 100 + index * 17
  const base = {
    heartRateBpm: Math.round(number(seed, 65, 88)),
    temperatureC: Math.round(number(seed + 1, 36.3, 37.2) * 10) / 10,
    oxygenSaturationPct: Math.round(number(seed + 2, 96, 99)),
    systolicBloodPressureMmHg: Math.round(number(seed + 3, 110, 132)),
    diastolicBloodPressureMmHg: Math.round(number(seed + 4, 70, 86)),
  }
  const cohort = patient.cohort
  if (cohort === 'observation' && index % 9 === 2)
    return { ...base, temperatureC: 39.3, heartRateBpm: 124 }
  if (cohort === 'active-alert' && index % 4 === 0)
    return { ...base, oxygenSaturationPct: 87, heartRateBpm: 126 }
  if (cohort === 'active-alert' && index % 4 === 1)
    return {
      ...base,
      systolicBloodPressureMmHg: 186,
      diastolicBloodPressureMmHg: 104,
    }
  if (cohort === 'recovery' && !isRecent && index % 5 < 2)
    return { ...base, oxygenSaturationPct: 88, heartRateBpm: 122 }
  return base
}

async function loadEvaluator() {
  const module =
    await import('../../functions/lib/alerts/evaluateVitalSigns.js')
  return module.evaluateVitalSigns
}

async function writeSeededUsers(db, auth, anchor) {
  const result = []
  for (const user of demoUsers) {
    let record
    try {
      record = await auth.getUserByEmail(user.email)
      record = await auth.updateUser(record.uid, {
        displayName: user.displayName,
        password: user.password,
        disabled: false,
        emailVerified: true,
      })
    } catch (error) {
      if (error?.code !== 'auth/user-not-found') throw error
      record = await auth.createUser({
        uid: user.id,
        email: user.email,
        displayName: user.displayName,
        password: user.password,
        disabled: false,
        emailVerified: true,
      })
    }
    await auth.setCustomUserClaims(record.uid, {
      role: user.role,
      active: user.active,
      demoSeedTag: DEMO_SEED_TAG,
    })
    await db
      .collection('users')
      .doc(record.uid)
      .set({
        uid: record.uid,
        email: user.email,
        normalizedEmail: user.email.toLowerCase(),
        displayName: user.displayName,
        normalizedDisplayName: user.displayName.toLowerCase(),
        role: user.role,
        status: user.active ? 'active' : 'inactive',
        createdAt: Timestamp.fromDate(seededDate(anchor, 30, result.length)),
        updatedAt: Timestamp.fromDate(anchor),
        lastLoginAt: null,
        createdBy: 'demo-data-seed',
        updatedBy: 'demo-data-seed',
        schemaVersion: 1,
        seedTag: DEMO_SEED_TAG,
        seedVersion: DEMO_SEED_VERSION,
      })
    result.push({ ...user, uid: record.uid })
  }
  return result
}

async function writePatients(db, users, anchor) {
  const doctors = users.filter((user) => user.role === 'doctor' && user.active)
  const nurses = users.filter((user) => user.role === 'nurse' && user.active)
  for (const [index, patient] of demoPatients.entries()) {
    await db
      .collection('patients')
      .doc(patient.id)
      .set({
        id: patient.id,
        syntheticPatientCode: patient.syntheticPatientCode,
        displayName: patient.displayName,
        normalizedSearch:
          `${patient.syntheticPatientCode} ${patient.displayName}`.toLowerCase(),
        ageBand: patient.ageBand,
        ward: patient.ward,
        bedNumber: patient.bedNumber,
        status: patient.status,
        assignedDoctorUid: doctors[index % doctors.length].uid,
        assignedNurseUid: nurses[index % nurses.length].uid,
        diagnosisSummary: `Synthetic ${patient.cohort} monitoring demonstration.`,
        isSynthetic: true,
        createdAt: Timestamp.fromDate(
          seededDate(anchor, 30 - (index % 10), index % 12),
        ),
        updatedAt: Timestamp.fromDate(seededDate(anchor, index % 5, index % 8)),
        createdBy: users[0].uid,
        updatedBy: users[index % users.length].uid,
        archivedAt:
          patient.status === 'archived'
            ? Timestamp.fromDate(seededDate(anchor, 8 + index, 2))
            : null,
        schemaVersion: 1,
        seedTag: DEMO_SEED_TAG,
        seedVersion: DEMO_SEED_VERSION,
      })
  }
}

function readingSchedule(patient, index) {
  if (patient.status === 'archived' || patient.status === 'discharged')
    return 16 + (index % 3)
  return 30
}

async function writeVitalsAndAlerts(db, users, anchor) {
  const evaluateVitalSigns = await loadEvaluator()
  const nurses = users.filter((user) => user.role === 'nurse' && user.active)
  const doctors = users.filter((user) => user.role === 'doctor' && user.active)
  const readings = []
  const alerts = []
  for (const [patientIndex, patient] of demoPatients.entries()) {
    const count = readingSchedule(patient, patientIndex)
    for (let index = 0; index < count; index += 1) {
      const isRecent =
        patient.status !== 'archived' &&
        patient.status !== 'discharged' &&
        index < 3
      const daysAgo = isRecent ? 0 : index < 10 ? index : 7 + (index - 10)
      const recordedAt = seededDate(
        anchor,
        daysAgo,
        (patientIndex * 3 + index * 2) % 20,
      )
      const id = `demo-vital-${String(patientIndex).padStart(2, '0')}-${String(index).padStart(3, '0')}`
      const recorder =
        index % 3 === 0
          ? doctors[index % doctors.length]
          : nurses[index % nurses.length]
      const source = index % 3 === 0 ? 'simulation' : 'manual'
      const readingStatus =
        index === count - 1 && patientIndex % 2 === 0 ? 'voided' : 'valid'
      const measures = measurements(patient, index, isRecent)
      const reading = {
        id,
        patientId: patient.id,
        patientNumber: patient.syntheticPatientCode,
        ...measures,
        note: 'Synthetic demonstration measurement only.',
        recordedAt: Timestamp.fromDate(recordedAt),
        recordedBy: recorder.uid,
        recordedByRole: recorder.role,
        source,
        ...(source === 'simulation'
          ? {
              simulationSessionId: `demo-session-${String(index % 20).padStart(2, '0')}`,
            }
          : {}),
        isSynthetic: true,
        schemaVersion: 1,
        readingStatus,
        voidedAt:
          readingStatus === 'voided'
            ? Timestamp.fromDate(new Date(recordedAt.getTime() + 300_000))
            : null,
        voidedBy: readingStatus === 'voided' ? users[0].uid : null,
        voidReason:
          readingStatus === 'voided'
            ? 'Synthetic duplicate measurement removed during demonstration.'
            : null,
        seedTag: DEMO_SEED_TAG,
        seedVersion: DEMO_SEED_VERSION,
      }
      await db.collection('vitalSigns').doc(id).set(reading)
      readings.push(reading)
      if (readingStatus !== 'valid') continue
      for (const candidate of evaluateVitalSigns(reading)) {
        alerts.push({ reading, candidate, createdAt: recordedAt })
      }
    }
  }
  const desiredAlerts = alerts.slice(0, 54)
  for (const [index, value] of desiredAlerts.entries()) {
    const status = index < 12 ? 'new' : index < 27 ? 'acknowledged' : 'resolved'
    const acknowledgement = new Date(value.createdAt.getTime() + 1_800_000)
    const resolution = new Date(value.createdAt.getTime() + 5_400_000)
    await db
      .collection('alerts')
      .doc(`${value.reading.id}_${value.candidate.ruleCode}`)
      .set({
        id: `${value.reading.id}_${value.candidate.ruleCode}`,
        patientId: value.reading.patientId,
        patientNumber: value.reading.patientNumber,
        vitalSignReadingId: value.reading.id,
        ruleVersion: 'DEMO_ALERT_RULES_V1',
        ...value.candidate,
        status,
        createdAt: Timestamp.fromDate(value.createdAt),
        acknowledgedAt:
          status === 'new' ? null : Timestamp.fromDate(acknowledgement),
        acknowledgedBy:
          status === 'new' ? null : users[(index + 7) % users.length].uid,
        acknowledgedByRole: status === 'new' ? null : 'nurse',
        resolvedAt:
          status === 'resolved' ? Timestamp.fromDate(resolution) : null,
        resolvedBy: status === 'resolved' ? users[2].uid : null,
        resolvedByRole: status === 'resolved' ? 'doctor' : null,
        resolutionNote:
          status === 'resolved'
            ? 'Synthetic reading returned to the configured demonstration range.'
            : null,
        isSynthetic: true,
        schemaVersion: 1,
        seedTag: DEMO_SEED_TAG,
        seedVersion: DEMO_SEED_VERSION,
      })
  }
  for (const patient of demoPatients) {
    const latest = readings
      .filter(
        (reading) =>
          reading.patientId === patient.id && reading.readingStatus === 'valid',
      )
      .sort(
        (left, right) =>
          right.recordedAt.toMillis() - left.recordedAt.toMillis(),
      )[0]
    if (!latest) continue
    await db
      .collection('patientVitalSummaries')
      .doc(patient.id)
      .set({
        id: latest.id,
        patientId: latest.patientId,
        patientNumber: latest.patientNumber,
        latestReadingId: latest.id,
        heartRateBpm: latest.heartRateBpm,
        temperatureC: latest.temperatureC,
        oxygenSaturationPct: latest.oxygenSaturationPct,
        systolicBloodPressureMmHg: latest.systolicBloodPressureMmHg,
        diastolicBloodPressureMmHg: latest.diastolicBloodPressureMmHg,
        recordedAt: latest.recordedAt,
        recordedBy: latest.recordedBy,
        recordedByRole: latest.recordedByRole,
        readingStatus: 'valid',
        isSynthetic: true,
        updatedAt: Timestamp.fromDate(anchor),
        schemaVersion: 1,
        seedTag: DEMO_SEED_TAG,
        seedVersion: DEMO_SEED_VERSION,
      })
  }
  return { readings, alertCount: desiredAlerts.length }
}

async function writeSimulations(db, users, anchor) {
  const actor = users.find((user) => user.role === 'nurse' && user.active)
  for (let index = 0; index < 20; index += 1) {
    const patient = demoPatients[index % 16]
    const createdAt = seededDate(
      anchor,
      index < 3 ? 0 : index < 10 ? index : 10 + index,
      index % 12,
    )
    const mode = simulationModes[index % simulationModes.length]
    const completed = index < 19
    await db
      .collection('simulationSessions')
      .doc(`demo-session-${String(index).padStart(2, '0')}`)
      .set({
        id: `demo-session-${String(index).padStart(2, '0')}`,
        patientId: patient.id,
        patientNumber: patient.syntheticPatientCode,
        mode,
        intervalSeconds: 5,
        maximumTicks: 3,
        createdBy: actor.uid,
        createdByRole: actor.role,
        randomSeed: 1100 + index * 37,
        scenarioVersion: 'DEMO_SIMULATION_SCENARIOS_V1',
        status: completed ? 'completed' : 'running',
        currentTick: completed ? 3 : 1,
        successfulTicks: completed ? 3 : 1,
        failedTicks: 0,
        generatedReadingCount: completed ? 3 : 1,
        generatedAlertCount: mode === 'normal' ? 0 : completed ? 2 : 1,
        latestReadingId: `demo-vital-${String(index % 16).padStart(2, '0')}-000`,
        createdAt: Timestamp.fromDate(createdAt),
        startedAt: Timestamp.fromDate(createdAt),
        lastTickAt: Timestamp.fromDate(new Date(createdAt.getTime() + 900_000)),
        stoppedAt: completed
          ? Timestamp.fromDate(new Date(createdAt.getTime() + 900_000))
          : null,
        stoppedBy: completed ? actor.uid : null,
        stopReason: completed ? 'maximum_ticks_reached' : null,
        isSynthetic: true,
        schemaVersion: 1,
        seedTag: DEMO_SEED_TAG,
        seedVersion: DEMO_SEED_VERSION,
      })
  }
}

async function writeAudit(db, users, anchor) {
  const actions = [
    'user_created',
    'patient_created',
    'patient_updated',
    'vital_sign_recorded',
    'vital_sign_voided',
    'alert_acknowledged',
    'alert_resolved',
    'simulation_started',
    'simulation_completed',
    'report_previewed',
    'report_generated',
  ]
  for (let index = 0; index < 88; index += 1) {
    const patient = demoPatients[index % demoPatients.length]
    const actor = users[index % users.length]
    const action = actions[index % actions.length]
    await db
      .collection('auditLogs')
      .doc(`demo-audit-${String(index).padStart(3, '0')}`)
      .set({
        action,
        actorUid: actor.uid,
        actorRole: actor.role,
        targetType: action.startsWith('alert')
          ? 'alert'
          : action.startsWith('simulation')
            ? 'simulationSession'
            : action.startsWith('vital')
              ? 'vitalSign'
              : 'patient',
        targetId: `${action}-${patient.id}-${index}`,
        patientId: patient.id,
        patientNumber: patient.syntheticPatientCode,
        changedFields: [],
        success: true,
        createdAt: Timestamp.fromDate(
          seededDate(anchor, index % 24, index % 18),
        ),
        timestamp: Timestamp.fromDate(
          seededDate(anchor, index % 24, index % 18),
        ),
        schemaVersion: 1,
        seedTag: DEMO_SEED_TAG,
        seedVersion: DEMO_SEED_VERSION,
      })
  }
}

async function countSeeded(db) {
  const counts = {}
  for (const collection of collectionNames) {
    counts[collection] = (
      await db
        .collection(collection)
        .where('seedTag', '==', DEMO_SEED_TAG)
        .get()
    ).size
  }
  return counts
}

export async function resetDemoData() {
  await assertDemoEmulators()
  const db = getFirestore(app())
  const auth = getAuth(app())
  const result = { removed: {}, preserved: {} }
  for (const collection of collectionNames) {
    const tagged = await db
      .collection(collection)
      .where('seedTag', '==', DEMO_SEED_TAG)
      .get()
    const all = await db.collection(collection).get()
    result.removed[collection] = tagged.size
    result.preserved[collection] = all.size - tagged.size
    for (const document of tagged.docs) await document.ref.delete()
  }
  let pageToken
  do {
    const page = await auth.listUsers(1_000, pageToken)
    for (const user of page.users) {
      if (user.customClaims?.demoSeedTag === DEMO_SEED_TAG)
        await auth.deleteUser(user.uid)
    }
    pageToken = page.pageToken
  } while (pageToken)
  return result
}

export async function seedDemoData() {
  await assertDemoEmulators()
  const db = getFirestore(app())
  const anchor = new Date()
  const users = await writeSeededUsers(db, getAuth(app()), anchor)
  await writePatients(db, users, anchor)
  const vitals = await writeVitalsAndAlerts(db, users, anchor)
  await writeSimulations(db, users, anchor)
  await writeAudit(db, users, anchor)
  return {
    anchor: anchor.toISOString(),
    users,
    readings: vitals.readings.length,
    alerts: vitals.alertCount,
    counts: await countSeeded(db),
  }
}

export async function verifyDemoData() {
  await assertDemoEmulators({ requireFunctions: true })
  const db = getFirestore(app())
  const auth = getAuth(app())
  const [users, patients, readings, summaries, alerts, sessions, audit] =
    await Promise.all(
      collectionNames.map((collection) =>
        db.collection(collection).where('seedTag', '==', DEMO_SEED_TAG).get(),
      ),
    )
  assert(users.size === 14, 'Expected 14 tagged user profiles.')
  assert(patients.size === 24, 'Expected 24 tagged patients.')
  assert(
    readings.size >= 550 && readings.size <= 750,
    'Vital reading count is outside the presentation range.',
  )
  assert(
    alerts.size >= 45 && alerts.size <= 65,
    'Alert count is outside the presentation range.',
  )
  assert(sessions.size === 20, 'Expected 20 simulation sessions.')
  assert(audit.size >= 80, 'Expected rich audit activity.')
  for (const user of demoUsers) {
    const record = await auth.getUser(user.id)
    assert(
      record.customClaims?.role === user.role &&
        record.customClaims?.active === user.active &&
        record.customClaims?.demoSeedTag === DEMO_SEED_TAG,
      `Custom claims are invalid for ${user.id}.`,
    )
  }
  const now = Date.now()
  const rows = readings.docs.map((document) => document.data())
  assert(
    rows.every((row) => row.recordedAt.toMillis() <= now),
    'Future reading found.',
  )
  assert(
    rows.filter((row) => row.readingStatus === 'voided').length >= 10,
    'Expected voided readings.',
  )
  assert(
    rows.filter((row) => row.recordedAt.toMillis() >= now - 86_400_000)
      .length >= 48,
    'Expected dense 24-hour data.',
  )
  const bedKeys = new Set()
  for (const patient of patients.docs.map((document) => document.data())) {
    if (['admitted', 'stable', 'critical'].includes(patient.status)) {
      const key = `${patient.ward}/${patient.bedNumber}`
      assert(!bedKeys.has(key), `Duplicate active bed ${key}.`)
      bedKeys.add(key)
    }
  }
  for (const summary of summaries.docs.map((document) => document.data())) {
    const matches = rows
      .filter(
        (row) =>
          row.patientId === summary.patientId && row.readingStatus === 'valid',
      )
      .sort((a, b) => b.recordedAt.toMillis() - a.recordedAt.toMillis())
    assert(
      matches[0]?.id === summary.latestReadingId,
      'Latest vital summary is incorrect.',
    )
  }
  for (const alert of alerts.docs.map((document) => document.data())) {
    const reading = rows.find((row) => row.id === alert.vitalSignReadingId)
    assert(reading, 'Alert without source reading.')
    assert(
      alert.createdAt.toMillis() >= reading.recordedAt.toMillis(),
      'Alert predates reading.',
    )
    if (alert.status !== 'new')
      assert(alert.acknowledgedAt, 'Acknowledged alert has no timestamp.')
    if (alert.status === 'resolved')
      assert(alert.resolvedAt, 'Resolved alert has no timestamp.')
  }
  return {
    users: users.size,
    patients: patients.size,
    readings: readings.size,
    alerts: alerts.size,
    sessions: sessions.size,
    audit: audit.size,
  }
}

export async function writeManifest(summary) {
  const directory = join(process.cwd(), 'docs', 'demo-data')
  await mkdir(directory, { recursive: true })
  const anchor = new Date(summary.anchor)
  const coverageStart = new Date(anchor.getTime() - 30 * 86_400_000)
  const contents = `# Demo Data Manifest

## Seed Identity

- Seed tag: \`${DEMO_SEED_TAG}\`
- Seed version: ${DEMO_SEED_VERSION}
- Seed execution time: ${summary.anchor}
- Timeline coverage: ${coverageStart.toISOString()} through ${summary.anchor}; no future timestamps
- Scope: local Firebase Emulator Suite for \`${DEMO_PROJECT_ID}\` only

## Accounts

| Role | Active | Inactive | Total |
| --- | ---: | ---: | ---: |
| Administrator | 2 | 0 | 2 |
| Doctor | 4 | 1 | 5 |
| Nurse | 6 | 1 | 7 |
| **Total** | **12** | **2** | **${summary.counts.users}** |

Presentation account emails: \`admin.demo@smart-hospital.local\`,
\`doctor.demo@smart-hospital.local\`, and \`nurse.demo@smart-hospital.local\`.
Passwords are intentionally excluded from this manifest.

## Patients

| Status | Count | Notes |
| --- | ---: | --- |
| Admitted | 8 | Active synthetic monitoring cohort |
| Stable | 6 | Includes observation and active-alert cohorts |
| Critical | 2 | Active recovery-context records |
| Discharged | 6 | Historical trends only |
| Archived | 2 | Historical records only |
| **Total** | **${summary.counts.patients}** | Stable IDs \`SYN-000101\`–\`SYN-000124\` |

Ward distribution: ICU A 4, ICU B 4, Emergency Observation 6, Internal Medicine 3,
Cardiac Monitoring 3, Surgical Recovery 4. Active bed assignments are unique.

## Monitoring and Alerts

| Dataset | Count | Detail |
| --- | ---: | --- |
| Vital readings | ${summary.counts.vitalSigns} | 605 valid, 12 voided; 48 readings in the last 24 hours |
| Reading source | 409 manual / 208 simulation | Deterministic, smooth fictional trends |
| Latest summaries | ${summary.counts.patientVitalSummaries} | Derived from each patient’s newest valid reading |
| Alerts | ${summary.counts.alerts} | 12 New, 15 Acknowledged, 27 Resolved; High and Critical coverage |
| Alert severity | 33 High / 21 Critical | Evaluated by the existing trusted evaluator |
| Simulation sessions | ${summary.counts.simulationSessions} | 19 completed, 1 running; all supported modes represented |
| Audit events | ${summary.counts.auditLogs} | Safe user, patient, vital, alert, simulation, and report activity |

## Supported Report Scenarios

- Patient Monitoring Summary: rich histories for every active patient.
- Vital Signs History: stable, observation, alert, and recovery trends.
- Alerts Report: New, Acknowledged, Resolved, High, and Critical examples.
- Operational Monitoring Summary: non-zero patients, readings, alerts, simulations,
  activity, and Admin-only user metrics.

All records are fictional, synthetic, non-clinical, and local-emulator-only. No
password, real personal data, PDF/Base64 payload, token, or report payload is stored
in this manifest or seeded audit data.
`
  await writeFile(join(directory, 'DEMO_DATA_MANIFEST.md'), contents)
}

export async function prepareDemoData() {
  await resetDemoData()
  const summary = await seedDemoData()
  const verified = await verifyDemoData()
  await writeManifest(summary)
  return { ...summary, verified }
}
