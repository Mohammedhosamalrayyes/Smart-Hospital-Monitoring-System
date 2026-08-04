export const SIMULATION_SCENARIO_VERSION =
  'DEMO_SIMULATION_SCENARIOS_V1' as const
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
export type SimulationStatus =
  'pending' | 'running' | 'stopped' | 'completed' | 'failed'
export type SimulationInput = {
  patientId: string
  mode: SimulationMode
  intervalSeconds: number
  maximumTicks: number
}
export type SimulationSession = SimulationInput & {
  id: string
  patientNumber: string
  createdBy: string
  createdByRole: string
  randomSeed: number
  scenarioVersion: typeof SIMULATION_SCENARIO_VERSION
  status: SimulationStatus
  currentTick: number
  successfulTicks: number
  failedTicks: number
  generatedReadingCount: number
  generatedAlertCount: number
  latestReadingId: string | null
  createdAt: unknown
  startedAt: unknown
  lastTickAt: unknown
  stoppedAt: unknown
  stoppedBy: string | null
  stopReason: string | null
  isSynthetic: true
  schemaVersion: 1
}
