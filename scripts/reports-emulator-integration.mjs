import { randomUUID } from 'node:crypto'
import {
  getApps,
  initializeApp as initializeAdminApp,
} from 'firebase-admin/app'
import { FieldValue, Timestamp, getFirestore } from 'firebase-admin/firestore'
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
const password = `Phase10${randomUUID()}Aa1`
const assert = (condition, message) => {
  if (!condition) throw new Error(message)
}

function client(name) {
  const app = initializeApp(
    {
      apiKey: 'demo-api-key',
      authDomain: `${projectId}.firebaseapp.com`,
      projectId,
      appId: `phase10-${name}`,
    },
    `phase10-${name}-${randomUUID()}`,
  )
  const auth = getAuth(app)
  const functions = getFunctions(app)
  connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true })
  connectFunctionsEmulator(functions, '127.0.0.1', 5001)
  return { auth, functions }
}

const call = (functions, name, data) =>
  httpsCallable(functions, name)(data).then((result) => result.data)

async function expectDenied(functions, name, data, allowedCodes) {
  try {
    await call(functions, name, data)
  } catch (error) {
    assert(
      allowedCodes.includes(error?.code),
      `${name} returned unexpected denial code ${error?.code}.`,
    )
    return
  }
  throw new Error(`${name} unexpectedly succeeded.`)
}

const reportRequest = (reportType, filters) => ({ reportType, filters })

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
  const inactive = await signIn('inactive')
  const guest = client('guest')

  await expectDenied(guest.functions, 'getReportCatalogCallable', {}, [
    'functions/unauthenticated',
  ])
  await expectDenied(inactive.functions, 'getReportCatalogCallable', {}, [
    'functions/permission-denied',
  ])

  for (const app of [admin, doctor, nurse]) {
    const catalog = await call(app.functions, 'getReportCatalogCallable', {})
    assert(
      catalog.reports.length === 4,
      'Every active staff role needs four reports.',
    )
  }

  const patient = await call(admin.functions, 'createManagedPatientCallable', {
    syntheticPatientCode: `SYN-PHASE10-${Date.now()}`,
    displayName: 'Synthetic Phase Ten Patient',
    ageBand: 'adult',
    ward: 'Demonstration Ward',
    bedNumber: 'R-10',
    status: 'admitted',
    assignedDoctorUid: null,
    assignedNurseUid: null,
    diagnosisSummary: 'Synthetic report demonstration summary.',
  })
  await call(nurse.functions, 'recordVitalSignsCallable', {
    patientId: patient.id,
    heartRateBpm: 72,
    temperatureC: 36.8,
    oxygenSaturationPct: 98,
    systolicBloodPressureMmHg: 120,
    diastolicBloodPressureMmHg: 80,
  })
  await call(nurse.functions, 'recordVitalSignsCallable', {
    patientId: patient.id,
    heartRateBpm: 132,
    temperatureC: 39.1,
    oxygenSaturationPct: 88,
    systolicBloodPressureMmHg: 184,
    diastolicBloodPressureMmHg: 94,
  })
  const session = await call(nurse.functions, 'startSimulationCallable', {
    patientId: patient.id,
    mode: 'low_oxygen',
    intervalSeconds: 5,
    maximumTicks: 1,
  })
  await call(nurse.functions, 'generateSimulationTickCallable', {
    sessionId: session.id,
    expectedTickNumber: 1,
    idempotencyKey: `${session.id}-1`,
  })

  const patientRequest = reportRequest('patient_monitoring_summary', {
    patientId: patient.id,
    range: 'last_7_days',
  })
  const patientPreview = await call(
    admin.functions,
    'previewReportCallable',
    patientRequest,
  )
  assert(
    patientPreview.summary.some(
      (item) =>
        item.label === 'Patient number' &&
        item.value === patient.syntheticPatientCode,
    ),
    'Patient report must contain the synthetic patient number.',
  )
  const patientPdf = await call(
    admin.functions,
    'generatePdfReportCallable',
    patientRequest,
  )
  const patientBytes = Buffer.from(patientPdf.base64Data, 'base64')
  const patientText = patientBytes.toString('latin1')
  assert(
    patientBytes.subarray(0, 5).toString() === '%PDF-',
    'PDF signature is invalid.',
  )
  assert(
    /^[a-z0-9-]+\.pdf$/.test(patientPdf.filename) &&
      !patientPdf.filename.includes('synthetic-phase-ten-patient'),
    'Patient PDF filename must be sanitized and omit the display name.',
  )
  assert(
    patientText.includes('SYNTHETIC DATA - NOT FOR CLINICAL USE') &&
      patientText.includes('Not medical advice'),
    'PDF watermark and disclaimer are required.',
  )

  const vitalRequest = reportRequest('vital_signs_history', {
    patientId: patient.id,
    range: 'last_30_days',
    source: 'all',
    readingStatus: 'all',
  })
  const vitalPdf = await call(
    nurse.functions,
    'generatePdfReportCallable',
    vitalRequest,
  )
  assert(
    vitalPdf.mimeType === 'application/pdf',
    'Nurse vital PDF must be generated.',
  )

  const alertRequest = reportRequest('alerts_report', {
    patientId: patient.id,
    range: 'last_30_days',
    severity: 'all',
    status: 'all',
  })
  const alertsPdf = await call(
    doctor.functions,
    'generatePdfReportCallable',
    alertRequest,
  )
  assert(alertsPdf.byteLength > 1000, 'Doctor alerts PDF must be non-empty.')

  const operationalRequest = reportRequest('operational_monitoring_summary', {
    range: 'last_24_hours',
  })
  const adminOperational = await call(
    admin.functions,
    'previewReportCallable',
    operationalRequest,
  )
  const doctorOperational = await call(
    doctor.functions,
    'previewReportCallable',
    operationalRequest,
  )
  const nurseOperational = await call(
    nurse.functions,
    'previewReportCallable',
    operationalRequest,
  )
  const userMetricLabels = [
    'Total users',
    'Active users',
    'Inactive users',
    'Administrators',
    'Doctors',
    'Nurses',
  ]
  assert(
    userMetricLabels.every((label) =>
      adminOperational.summary.some((item) => item.label === label),
    ),
    'Admin operational summary must include user metrics.',
  )
  for (const preview of [doctorOperational, nurseOperational]) {
    assert(
      preview.summary.every((item) => !userMetricLabels.includes(item.label)),
      'Doctor and Nurse operational summaries must omit all user metrics.',
    )
  }
  const operationalPdf = await call(
    admin.functions,
    'generatePdfReportCallable',
    operationalRequest,
  )
  assert(
    operationalPdf.filename ===
      `operational-summary-${operationalPdf.generatedAt.slice(0, 10)}.pdf`,
    'Operational filename must be deterministic and sanitized.',
  )

  await expectDenied(
    admin.functions,
    'previewReportCallable',
    reportRequest('unknown_report', { range: 'last_24_hours' }),
    ['functions/invalid-argument'],
  )

  const adminApp = getApps()[0] ?? initializeAdminApp({ projectId })
  const db = getFirestore(adminApp)
  const batch = db.batch()
  const now = Date.now()
  for (let index = 0; index < 301; index += 1) {
    const reference = db.collection('vitalSigns').doc(`phase10-limit-${index}`)
    batch.set(reference, {
      id: reference.id,
      patientId: patient.id,
      patientNumber: patient.syntheticPatientCode,
      heartRateBpm: 70,
      temperatureC: 36.8,
      oxygenSaturationPct: 98,
      systolicBloodPressureMmHg: 120,
      diastolicBloodPressureMmHg: 80,
      recordedAt: Timestamp.fromMillis(now - index * 1000),
      recordedBy: seed.users.find((user) => user.key === 'nurse').uid,
      recordedByRole: 'nurse',
      source: 'manual',
      isSynthetic: true,
      schemaVersion: 1,
      readingStatus: 'valid',
      voidedAt: null,
      voidedBy: null,
      voidReason: null,
    })
  }
  await batch.commit()
  const boundedPreview = await call(
    nurse.functions,
    'previewReportCallable',
    vitalRequest,
  )
  assert(
    boundedPreview.resultCount === 300 && boundedPreview.truncation.truncated,
    'Vital report must enforce 300 rows and expose truncation metadata.',
  )

  const audit = await db
    .collection('auditLogs')
    .where('action', 'in', ['report_previewed', 'report_generated'])
    .get()
  assert(
    audit.size >= 9,
    'Report preview and generation audit metadata is required.',
  )
  for (const document of audit.docs) {
    const data = document.data()
    assert(
      !('base64Data' in data) &&
        !('pdf' in data) &&
        !('reportData' in data) &&
        !('password' in data) &&
        !('token' in data),
      'Report audit logs must never contain report content or credentials.',
    )
  }

  const health = await fetch(
    `http://127.0.0.1:5001/${projectId}/us-central1/healthCheck`,
  )
  assert(health.ok, 'healthCheck must remain operational.')
  const healthData = await health.json()
  assert(
    healthData.status === 'ok',
    'healthCheck response must remain healthy.',
  )
  await db.collection('auditLogs').add({
    action: 'phase10_integration_completed',
    success: true,
    createdAt: FieldValue.serverTimestamp(),
    schemaVersion: 1,
  })
  console.log('Phase 10 reports emulator integration checks passed.')
}

run().catch((error) => {
  console.error(error instanceof Error ? error.message : String(error))
  process.exitCode = 1
})
