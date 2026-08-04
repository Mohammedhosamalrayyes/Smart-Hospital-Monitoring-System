import { FieldValue } from 'firebase-admin/firestore'
import { HttpsError } from 'firebase-functions/v2/https'
import { buildAccessContext } from '../auth/accessContext.js'
import type { CallableAuthContext } from '../auth/authTypes.js'
import { adminDb } from '../users/userRepository.js'
import { recordTrustedVitalSigns } from '../vitalSigns/vitalSignManagement.js'
import { generateScenarioReading } from './simulationScenarios.js'
import {
  SIMULATION_SCENARIO_VERSION,
  type SimulationInput,
  type SimulationMode,
  type SimulationSession,
} from './simulationTypes.js'

const modes: SimulationMode[] = [
  'normal',
  'fever',
  'low_oxygen',
  'tachycardia',
  'bradycardia',
  'hypertension',
  'hypotension',
  'mixed_critical',
  'random',
]
function caller(auth: CallableAuthContext | null | undefined) {
  const value = buildAccessContext(auth)
  if (!value.active)
    throw new HttpsError(
      'permission-denied',
      'An active staff account is required.',
    )
  return value
}
function object(value: unknown) {
  if (value === null || typeof value !== 'object' || Array.isArray(value))
    throw new HttpsError('invalid-argument', 'Invalid simulation request.')
  return value as Record<string, unknown>
}
function input(value: unknown): SimulationInput {
  const data = object(value)
  if (
    Object.keys(data).some(
      (key) =>
        !['patientId', 'mode', 'intervalSeconds', 'maximumTicks'].includes(key),
    ) ||
    typeof data.patientId !== 'string' ||
    !modes.includes(data.mode as SimulationMode) ||
    typeof data.intervalSeconds !== 'number' ||
    !Number.isInteger(data.intervalSeconds) ||
    data.intervalSeconds < 5 ||
    data.intervalSeconds > 60 ||
    typeof data.maximumTicks !== 'number' ||
    !Number.isInteger(data.maximumTicks) ||
    data.maximumTicks < 1 ||
    data.maximumTicks > 360
  )
    throw new HttpsError(
      'invalid-argument',
      'Simulation configuration is invalid.',
    )
  return {
    patientId: data.patientId,
    mode: data.mode as SimulationMode,
    intervalSeconds: data.intervalSeconds,
    maximumTicks: data.maximumTicks,
  }
}
async function audit(
  action: string,
  session: Record<string, unknown>,
  actorUid: string,
  actorRole: string,
  extras = {},
) {
  await adminDb()
    .collection('auditLogs')
    .add({
      action,
      actorUid,
      actorRole,
      targetType: 'simulationSession',
      targetId: session.id,
      patientId: session.patientId,
      patientNumber: session.patientNumber,
      scenarioMode: session.mode,
      scenarioVersion: session.scenarioVersion,
      ...extras,
      success: true,
      createdAt: FieldValue.serverTimestamp(),
      schemaVersion: 1,
    })
}
async function patient(patientId: string) {
  const snapshot = await adminDb().collection('patients').doc(patientId).get()
  const value = snapshot.data()
  if (
    !snapshot.exists ||
    value?.isSynthetic !== true ||
    value.status === 'archived'
  )
    throw new HttpsError(
      'failed-precondition',
      'A synthetic active patient is required.',
    )
  return value as { syntheticPatientCode: string }
}

export async function startSimulation(
  auth: CallableAuthContext | null | undefined,
  data: unknown,
) {
  const active = caller(auth)
  if (!['admin', 'nurse'].includes(active.role))
    throw new HttpsError('permission-denied', 'You cannot start simulations.')
  const config = input(data)
  const patientRecord = await patient(config.patientId)
  const running = await adminDb()
    .collection('simulationSessions')
    .where('patientId', '==', config.patientId)
    .where('status', '==', 'running')
    .get()
  if (!running.empty)
    throw new HttpsError(
      'already-exists',
      'A running simulation already exists for this patient.',
    )
  const ref = adminDb().collection('simulationSessions').doc()
  const session = {
    ...config,
    id: ref.id,
    patientNumber: patientRecord.syntheticPatientCode,
    createdBy: active.uid,
    createdByRole: active.role,
    randomSeed: Math.floor(Math.random() * 2_000_000_000),
    scenarioVersion: SIMULATION_SCENARIO_VERSION,
    status: 'running' as const,
    currentTick: 0,
    successfulTicks: 0,
    failedTicks: 0,
    generatedReadingCount: 0,
    generatedAlertCount: 0,
    latestReadingId: null,
    createdAt: FieldValue.serverTimestamp(),
    startedAt: FieldValue.serverTimestamp(),
    lastTickAt: null,
    stoppedAt: null,
    stoppedBy: null,
    stopReason: null,
    isSynthetic: true as const,
    schemaVersion: 1 as const,
  }
  await ref.create(session)
  await audit('simulation_started', session, active.uid, active.role)
  return {
    id: ref.id,
    status: session.status,
    patientId: config.patientId,
    maximumTicks: config.maximumTicks,
  }
}

export async function generateSimulationTick(
  auth: CallableAuthContext | null | undefined,
  data: unknown,
) {
  const active = caller(auth)
  if (!['admin', 'nurse'].includes(active.role))
    throw new HttpsError('permission-denied', 'You cannot run simulations.')
  const request = object(data)
  if (
    Object.keys(request).some(
      (key) =>
        !['sessionId', 'expectedTickNumber', 'idempotencyKey'].includes(key),
    ) ||
    typeof request.sessionId !== 'string' ||
    typeof request.expectedTickNumber !== 'number' ||
    !Number.isInteger(request.expectedTickNumber) ||
    typeof request.idempotencyKey !== 'string' ||
    request.idempotencyKey.length < 8 ||
    request.idempotencyKey.length > 120
  )
    throw new HttpsError(
      'invalid-argument',
      'Simulation tick input is invalid.',
    )
  const ref = adminDb().collection('simulationSessions').doc(request.sessionId)
  const expectedTickNumber = request.expectedTickNumber
  const tickRef = ref
    .collection('processedTicks')
    .doc(String(expectedTickNumber))
  const session = await adminDb().runTransaction(async (transaction) => {
    const snapshot = await transaction.get(ref)
    if (!snapshot.exists)
      throw new HttpsError('not-found', 'Simulation session not found.')
    const value = snapshot.data() as SimulationSession
    if (value.status !== 'running') return value
    if (expectedTickNumber <= value.currentTick) return value
    if (expectedTickNumber !== value.currentTick + 1)
      throw new HttpsError(
        'failed-precondition',
        'Simulation tick is out of order.',
      )
    const activePatient = await transaction.get(
      adminDb().collection('patients').doc(value.patientId),
    )
    if (!activePatient.exists || activePatient.data()?.status === 'archived') {
      transaction.update(ref, {
        status: 'stopped',
        stopReason: 'patient_archived',
        stoppedAt: FieldValue.serverTimestamp(),
        stoppedBy: active.uid,
      })
      return { ...value, status: 'stopped' }
    }
    transaction.set(tickRef, {
      idempotencyKey: request.idempotencyKey,
      tickNumber: expectedTickNumber,
      createdAt: FieldValue.serverTimestamp(),
      isSynthetic: true,
    })
    transaction.update(ref, {
      currentTick: expectedTickNumber,
      lastTickAt: FieldValue.serverTimestamp(),
    })
    return { ...value, currentTick: expectedTickNumber }
  })
  if (
    session.status !== 'running' ||
    session.currentTick !== expectedTickNumber
  )
    return {
      status: session.status,
      tick: session.currentTick,
      duplicate: true,
    }
  const measures = generateScenarioReading(
    session.mode,
    session.randomSeed,
    expectedTickNumber,
  )
  const reading = await recordTrustedVitalSigns(
    active,
    {
      patientId: session.patientId,
      ...measures,
      note: `Synthetic simulation tick ${expectedTickNumber}.`,
    },
    {
      source: 'simulation',
      simulationSessionId: session.id,
      readingId: `${session.id}_${expectedTickNumber}`,
    },
  )
  const alerts = (
    await adminDb()
      .collection('alerts')
      .where('vitalSignReadingId', '==', reading.id)
      .get()
  ).size
  const completed = expectedTickNumber >= session.maximumTicks
  await ref.update({
    successfulTicks: FieldValue.increment(1),
    generatedReadingCount: FieldValue.increment(1),
    generatedAlertCount: FieldValue.increment(alerts),
    latestReadingId: reading.id,
    ...(completed
      ? {
          status: 'completed',
          stoppedAt: FieldValue.serverTimestamp(),
          stopReason: 'maximum_ticks_reached',
        }
      : {}),
  })
  await audit(
    completed ? 'simulation_completed' : 'simulation_tick_generated',
    { ...session, id: session.id },
    active.uid,
    active.role,
    {
      tickNumber: expectedTickNumber,
      readingId: reading.id,
      generatedAlertCount: alerts,
    },
  )
  return {
    status: completed ? 'completed' : 'running',
    tick: expectedTickNumber,
    reading,
    generatedAlertCount: alerts,
    duplicate: false,
  }
}

export async function stopSimulation(
  auth: CallableAuthContext | null | undefined,
  data: unknown,
) {
  const active = caller(auth)
  if (!['admin', 'nurse'].includes(active.role))
    throw new HttpsError('permission-denied', 'You cannot stop simulations.')
  const request = object(data)
  if (
    Object.keys(request).some((key) => key !== 'sessionId') ||
    typeof request.sessionId !== 'string'
  )
    throw new HttpsError('invalid-argument', 'Session ID is required.')
  const ref = adminDb().collection('simulationSessions').doc(request.sessionId)
  const snapshot = await ref.get()
  if (!snapshot.exists)
    throw new HttpsError('not-found', 'Simulation session not found.')
  const session = snapshot.data() as SimulationSession
  if (session.status !== 'running')
    return { id: session.id, status: session.status }
  await ref.update({
    status: 'stopped',
    stoppedAt: FieldValue.serverTimestamp(),
    stoppedBy: active.uid,
    stopReason: 'user_requested',
  })
  await audit('simulation_stopped', session, active.uid, active.role, {
    previousStatus: 'running',
    newStatus: 'stopped',
  })
  return { id: session.id, status: 'stopped' }
}

export async function getSimulationSession(
  auth: CallableAuthContext | null | undefined,
  data: unknown,
) {
  caller(auth)
  const request = object(data)
  if (
    Object.keys(request).some((key) => key !== 'id') ||
    typeof request.id !== 'string'
  )
    throw new HttpsError('invalid-argument', 'Session ID is required.')
  const snapshot = await adminDb()
    .collection('simulationSessions')
    .doc(request.id)
    .get()
  if (!snapshot.exists)
    throw new HttpsError('not-found', 'Simulation session not found.')
  return snapshot.data()
}
export async function listSimulationSessions(
  auth: CallableAuthContext | null | undefined,
  data: unknown,
) {
  caller(auth)
  const request = object(data)
  const page = typeof request.page === 'number' ? request.page : 1
  const pageSize = typeof request.pageSize === 'number' ? request.pageSize : 20
  const sessions = (
    await adminDb()
      .collection('simulationSessions')
      .where('isSynthetic', '==', true)
      .get()
  ).docs
    .map((doc) => doc.data() as SimulationSession)
    .filter(
      (session) =>
        !request.patientId || session.patientId === request.patientId,
    )
    .filter(
      (session) =>
        !request.status ||
        request.status === 'all' ||
        session.status === request.status,
    )
    .filter(
      (session) =>
        !request.mode ||
        request.mode === 'all' ||
        session.mode === request.mode,
    )
    .slice((page - 1) * pageSize, page * pageSize)
  return {
    sessions,
    page,
    pageSize,
    total: sessions.length,
    hasNextPage: false,
  }
}
