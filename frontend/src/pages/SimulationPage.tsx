import { useCallback, useEffect, useRef, useState } from 'react'
import { normalizeServiceError } from '../services/serviceErrors'
import { useAuth } from '../auth/useAuth'
import { listManagedPatients, type PatientRecord } from '../services/patients'
import {
  generateSimulationTick,
  listSimulationSessions,
  startSimulation,
  stopSimulation,
  type SimulationMode,
  type SimulationSession,
} from '../services/simulation'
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
export function SimulationPage() {
  const auth = useAuth()
  const canOperate = ['admin', 'nurse'].includes(auth.user?.role ?? 'doctor')
  const [patients, setPatients] = useState<PatientRecord[]>([])
  const [patientId, setPatientId] = useState('')
  const [mode, setMode] = useState<SimulationMode>('normal')
  const [intervalSeconds, setIntervalSeconds] = useState(5)
  const [maximumTicks, setMaximumTicks] = useState(3)
  const [session, setSession] = useState<SimulationSession | null>(null)
  const [history, setHistory] = useState<SimulationSession[]>([])
  const [error, setError] = useState<string | null>(null)
  const timer = useRef<number | null>(null)
  const stopTimer = () => {
    if (timer.current !== null) {
      window.clearInterval(timer.current)
      timer.current = null
    }
  }
  const load = async () => {
    try {
      const result = await listSimulationSessions({ page: 1, pageSize: 10 })
      setHistory(result.sessions)
    } catch (caught) {
      setError(
        normalizeServiceError(caught, 'Unable to load simulation sessions.'),
      )
    }
  }
  useEffect(() => {
    void listManagedPatients({
      search: '',
      status: 'all',
      ward: '',
      page: 1,
      pageSize: 50,
    }).then((r) => setPatients(r.patients))
    void load()
    return stopTimer
  }, [])
  const tick = useCallback(async () => {
    if (!session) return
    try {
      const result = await generateSimulationTick({
        sessionId: session.id,
        expectedTickNumber: session.currentTick + 1,
        idempotencyKey: `${session.id}-${session.currentTick + 1}`,
      })
      setSession((current) =>
        current
          ? {
              ...current,
              currentTick: result.tick,
              status: result.status as SimulationSession['status'],
              generatedAlertCount:
                current.generatedAlertCount + result.generatedAlertCount,
            }
          : current,
      )
      if (result.status !== 'running') void load()
    } catch (caught) {
      setError(
        normalizeServiceError(
          caught,
          'Unable to generate a simulation reading.',
        ),
      )
      stopTimer()
    }
  }, [session])
  useEffect(() => {
    if (!session || session.status !== 'running') {
      stopTimer()
      return
    }
    stopTimer()
    timer.current = window.setInterval(() => {
      void tick()
    }, session.intervalSeconds * 1000)
    return stopTimer
  }, [session, tick])
  const start = async () => {
    try {
      const created = await startSimulation({
        patientId,
        mode,
        intervalSeconds,
        maximumTicks,
      })
      setSession({
        ...created,
        patientNumber: '',
        mode,
        intervalSeconds,
        maximumTicks,
        currentTick: 0,
        generatedAlertCount: 0,
        latestReadingId: null,
      })
      void load()
    } catch (caught) {
      setError(normalizeServiceError(caught, 'Unable to start the simulation.'))
    }
  }
  const stop = async () => {
    if (!session) return
    await stopSimulation(session.id)
    setSession({ ...session, status: 'stopped' })
    stopTimer()
    void load()
  }
  return (
    <section
      className="page-panel wide-panel simulation-page"
      aria-labelledby="page-title"
    >
      <p className="eyebrow">Synthetic demonstration only</p>
      <h1 id="page-title">Simulation</h1>
      <p>
        Server-generated synthetic readings only. This is not medical monitoring
        or clinical guidance.
      </p>
      {error && (
        <div className="error-summary" role="alert">
          {error}
        </div>
      )}
      {canOperate ? (
        <div className="filters-bar">
          <label>
            Patient
            <select
              value={patientId}
              onChange={(e) => setPatientId(e.target.value)}
            >
              <option value="">Select patient</option>
              {patients.map((p) => (
                <option value={p.id} key={p.id}>
                  {p.syntheticPatientCode}
                </option>
              ))}
            </select>
          </label>
          <label>
            Scenario
            <select
              value={mode}
              onChange={(e) => setMode(e.target.value as SimulationMode)}
            >
              {modes.map((value) => (
                <option value={value} key={value}>
                  {value}
                </option>
              ))}
            </select>
          </label>
          <label>
            Interval seconds
            <input
              type="number"
              min="5"
              max="60"
              value={intervalSeconds}
              onChange={(e) => setIntervalSeconds(Number(e.target.value))}
            />
          </label>
          <label>
            Maximum ticks
            <input
              type="number"
              min="1"
              max="360"
              value={maximumTicks}
              onChange={(e) => setMaximumTicks(Number(e.target.value))}
            />
          </label>
          <button
            className="primary-button"
            disabled={!patientId || session?.status === 'running'}
            onClick={() => void start()}
          >
            Start Simulation
          </button>
        </div>
      ) : null}
      {session ? (
        <div
          className={`status-grid simulation-status${session.status === 'running' ? ' simulation-running' : ''}`}
        >
          <div className="status-card">
            <dt>Status</dt>
            <dd>{session.status}</dd>
          </div>
          <div className="status-card">
            <dt>Tick progress</dt>
            <dd>
              {session.currentTick}/{session.maximumTicks}
            </dd>
          </div>
          <div className="status-card">
            <dt>Alerts generated</dt>
            <dd>{session.generatedAlertCount}</dd>
          </div>
        </div>
      ) : (
        <p className="table-state">No active synthetic simulation session.</p>
      )}
      {canOperate && session?.status === 'running' ? (
        <button className="secondary-button" onClick={() => void stop()}>
          Stop Simulation
        </button>
      ) : null}
      <h2>Session History</h2>
      {history.length ? (
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Patient</th>
                <th>Scenario</th>
                <th>Status</th>
                <th>Progress</th>
              </tr>
            </thead>
            <tbody>
              {history.map((item) => (
                <tr key={item.id}>
                  <td>{item.patientNumber}</td>
                  <td>{item.mode}</td>
                  <td>{item.status}</td>
                  <td>
                    {item.currentTick}/{item.maximumTicks}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="table-state">No synthetic sessions recorded.</p>
      )}
    </section>
  )
}
