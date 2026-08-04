import { httpsCallable } from 'firebase/functions'
import { functions } from '../config/firebase'
export type SimulationMode =
  | 'normal'
  | 'fever'
  | 'low_oxygen'
  | 'tachycardia'
  | 'bradycardia'
  | 'hypertension'
  | 'hypotension'
  | 'mixed_critical'
  | 'random'
export type SimulationSession = {
  id: string
  patientId: string
  patientNumber: string
  mode: SimulationMode
  intervalSeconds: number
  maximumTicks: number
  status: 'running' | 'stopped' | 'completed' | 'failed' | 'pending'
  currentTick: number
  generatedAlertCount: number
  latestReadingId: string | null
}
export async function startSimulation(input: {
  patientId: string
  mode: SimulationMode
  intervalSeconds: number
  maximumTicks: number
}) {
  return (
    await httpsCallable<typeof input, SimulationSession>(
      functions,
      'startSimulationCallable',
    )(input)
  ).data
}
export async function generateSimulationTick(input: {
  sessionId: string
  expectedTickNumber: number
  idempotencyKey: string
}) {
  return (
    await httpsCallable<
      typeof input,
      { status: string; tick: number; generatedAlertCount: number }
    >(
      functions,
      'generateSimulationTickCallable',
    )(input)
  ).data
}
export async function stopSimulation(sessionId: string) {
  return (
    await httpsCallable<{ sessionId: string }, { id: string; status: string }>(
      functions,
      'stopSimulationCallable',
    )({ sessionId })
  ).data
}
export async function listSimulationSessions(input: {
  patientId?: string
  status?: string
  mode?: string
  page: number
  pageSize: number
}) {
  return (
    await httpsCallable<
      typeof input,
      { sessions: SimulationSession[]; total: number }
    >(
      functions,
      'listSimulationSessionsCallable',
    )(input)
  ).data
}
