import { onCall, onRequest } from 'firebase-functions/v2/https'
import { buildAccessContext } from './auth/accessContext.js'
import { createHealthCheck } from './services/health.js'
import {
  changeManagedUserRole,
  createManagedUser,
  listManagedUsers,
  setManagedUserStatus,
  updateManagedUserProfile,
} from './users/userManagement.js'
import {
  archiveManagedPatient,
  createManagedPatient,
  getManagedPatient,
  listManagedPatients,
  restoreManagedPatient,
  updateManagedPatient,
} from './patients/patientManagement.js'
import {
  getLatestVitalSigns,
  listPatientVitalSigns,
  recordVitalSigns,
  voidVitalSignReading,
} from './vitalSigns/vitalSignManagement.js'
import {
  acknowledgeAlert,
  getPatientAlerts,
  listAlerts,
  resolveAlert,
} from './alerts/alertManagement.js'
import {
  generateSimulationTick,
  getSimulationSession,
  listSimulationSessions,
  startSimulation,
  stopSimulation,
} from './simulation/simulationManagement.js'
import {
  getDashboardOverview,
  getDashboardTrends,
  getRecentDashboardActivity,
} from './dashboard/dashboardManagement.js'
import {
  generatePdfReport,
  getReportCatalog,
  previewReport,
} from './reports/reportManagement.js'

export const healthCheck = onRequest(
  {
    region: 'us-central1',
    cors: [/^http:\/\/localhost:\d+$/, /^http:\/\/127\.0\.0\.1:\d+$/],
  },
  (_request, response) => {
    try {
      response.status(200).json(createHealthCheck())
    } catch {
      response.status(500).json({
        status: 'error',
        service: 'smart-hospital-functions',
        environment: 'local',
        timestamp: new Date().toISOString(),
      })
    }
  },
)

export const getMyAccessContext = onCall(
  {
    region: 'us-central1',
  },
  (request) => buildAccessContext(request.auth),
)

export const listManagedUsersCallable = onCall(
  {
    region: 'us-central1',
  },
  (request) => listManagedUsers(request.auth, request.data),
)

export const createManagedUserCallable = onCall(
  {
    region: 'us-central1',
  },
  (request) => createManagedUser(request.auth, request.data),
)

export const updateManagedUserProfileCallable = onCall(
  {
    region: 'us-central1',
  },
  (request) => updateManagedUserProfile(request.auth, request.data),
)

export const changeManagedUserRoleCallable = onCall(
  {
    region: 'us-central1',
  },
  (request) => changeManagedUserRole(request.auth, request.data),
)

export const setManagedUserStatusCallable = onCall(
  {
    region: 'us-central1',
  },
  (request) => setManagedUserStatus(request.auth, request.data),
)

export const listManagedPatientsCallable = onCall(
  { region: 'us-central1' },
  (request) => listManagedPatients(request.auth ?? null, request.data),
)

export const getManagedPatientCallable = onCall(
  { region: 'us-central1' },
  (request) => getManagedPatient(request.auth ?? null, request.data),
)

export const createManagedPatientCallable = onCall(
  { region: 'us-central1' },
  (request) => createManagedPatient(request.auth ?? null, request.data),
)

export const updateManagedPatientCallable = onCall(
  { region: 'us-central1' },
  (request) => updateManagedPatient(request.auth ?? null, request.data),
)

export const archiveManagedPatientCallable = onCall(
  { region: 'us-central1' },
  (request) => archiveManagedPatient(request.auth ?? null, request.data),
)

export const restoreManagedPatientCallable = onCall(
  { region: 'us-central1' },
  (request) => restoreManagedPatient(request.auth ?? null, request.data),
)

export const recordVitalSignsCallable = onCall(
  { region: 'us-central1' },
  (request) => recordVitalSigns(request.auth ?? null, request.data),
)
export const getLatestVitalSignsCallable = onCall(
  { region: 'us-central1' },
  (request) => getLatestVitalSigns(request.auth ?? null, request.data),
)
export const listPatientVitalSignsCallable = onCall(
  { region: 'us-central1' },
  (request) => listPatientVitalSigns(request.auth ?? null, request.data),
)
export const voidVitalSignReadingCallable = onCall(
  { region: 'us-central1' },
  (request) => voidVitalSignReading(request.auth ?? null, request.data),
)
export const listAlertsCallable = onCall({ region: 'us-central1' }, (request) =>
  listAlerts(request.auth ?? null, request.data),
)
export const acknowledgeAlertCallable = onCall(
  { region: 'us-central1' },
  (request) => acknowledgeAlert(request.auth ?? null, request.data),
)
export const getPatientAlertsCallable = onCall(
  { region: 'us-central1' },
  (request) => getPatientAlerts(request.auth ?? null, request.data),
)
export const resolveAlertCallable = onCall(
  { region: 'us-central1' },
  (request) => resolveAlert(request.auth ?? null, request.data),
)
export const startSimulationCallable = onCall(
  { region: 'us-central1' },
  (request) => startSimulation(request.auth ?? null, request.data),
)
export const generateSimulationTickCallable = onCall(
  { region: 'us-central1' },
  (request) => generateSimulationTick(request.auth ?? null, request.data),
)
export const stopSimulationCallable = onCall(
  { region: 'us-central1' },
  (request) => stopSimulation(request.auth ?? null, request.data),
)
export const getSimulationSessionCallable = onCall(
  { region: 'us-central1' },
  (request) => getSimulationSession(request.auth ?? null, request.data),
)
export const listSimulationSessionsCallable = onCall(
  { region: 'us-central1' },
  (request) => listSimulationSessions(request.auth ?? null, request.data),
)
export const getDashboardOverviewCallable = onCall(
  { region: 'us-central1' },
  (request) => getDashboardOverview(request.auth ?? null, request.data),
)
export const getDashboardTrendsCallable = onCall(
  { region: 'us-central1' },
  (request) => getDashboardTrends(request.auth ?? null, request.data),
)
export const getRecentDashboardActivityCallable = onCall(
  { region: 'us-central1' },
  (request) => getRecentDashboardActivity(request.auth ?? null, request.data),
)
export const getReportCatalogCallable = onCall(
  { region: 'us-central1' },
  (request) => getReportCatalog(request.auth ?? null, request.data),
)
export const previewReportCallable = onCall(
  { region: 'us-central1' },
  (request) => previewReport(request.auth ?? null, request.data),
)
export const generatePdfReportCallable = onCall(
  { region: 'us-central1', timeoutSeconds: 120, memory: '512MiB' },
  (request) => generatePdfReport(request.auth ?? null, request.data),
)
