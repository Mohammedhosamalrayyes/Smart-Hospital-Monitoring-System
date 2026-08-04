import {
  cleanup,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import App from './App'
import { AuthContext, type AuthContextValue } from './auth/AuthContext'
import { parseAuthClaims, type AuthRole } from './auth/authTypes'

const userServiceMocks = vi.hoisted(() => ({
  listManagedUsers: vi.fn(),
  createManagedUser: vi.fn(),
  updateManagedUserProfile: vi.fn(),
  changeManagedUserRole: vi.fn(),
  setManagedUserStatus: vi.fn(),
}))

const patientServiceMocks = vi.hoisted(() => ({
  listManagedPatients: vi.fn(),
  getManagedPatient: vi.fn(),
  createManagedPatient: vi.fn(),
  updateManagedPatient: vi.fn(),
  archiveManagedPatient: vi.fn(),
}))

const vitalServiceMocks = vi.hoisted(() => ({
  getLatestVitalSigns: vi.fn(),
  listPatientVitalSigns: vi.fn(),
  recordVitalSigns: vi.fn(),
  voidVitalSignReading: vi.fn(),
}))

const alertServiceMocks = vi.hoisted(() => ({
  listAlerts: vi.fn(),
  acknowledgeAlert: vi.fn(),
  resolveAlert: vi.fn(),
}))

const reportServiceMocks = vi.hoisted(() => ({
  getReportCatalog: vi.fn(),
  previewReport: vi.fn(),
  generatePdfReport: vi.fn(),
  downloadPdf: vi.fn(),
}))

vi.mock('./services/health', () => ({
  fetchHealthCheck: vi.fn(() =>
    Promise.resolve({
      status: 'ok',
      service: 'smart-hospital-functions',
      environment: 'local',
      timestamp: new Date().toISOString(),
      version: '1.0.0',
    }),
  ),
}))

vi.mock('./services/users', () => userServiceMocks)
vi.mock('./services/patients', () => patientServiceMocks)
vi.mock('./services/vitals', () => vitalServiceMocks)
vi.mock('./services/alerts', () => alertServiceMocks)
vi.mock('./services/reports', () => reportServiceMocks)

const syntheticUsers = [
  {
    uid: 'admin-uid',
    email: 'admin.local@smart-hospital.local',
    displayName: 'Synthetic Admin',
    role: 'admin',
    status: 'active',
    createdAt: null,
    updatedAt: null,
    lastLoginAt: null,
    createdBy: 'local-auth-seed',
    schemaVersion: 1,
  },
  {
    uid: 'doctor-uid',
    email: 'doctor.local@smart-hospital.local',
    displayName: 'Synthetic Doctor',
    role: 'doctor',
    status: 'active',
    createdAt: null,
    updatedAt: null,
    lastLoginAt: null,
    createdBy: 'local-auth-seed',
    schemaVersion: 1,
  },
] as const

const syntheticPatients = [
  {
    id: 'synthetic-patient-1',
    syntheticPatientCode: 'SYN-TEST-1001',
    displayName: 'Synthetic Test Patient',
    ageBand: 'adult' as const,
    ward: 'General Ward',
    bedNumber: 'A-01',
    status: 'stable' as const,
    assignedDoctorUid: null,
    assignedNurseUid: null,
    diagnosisSummary: 'Synthetic training scenario.',
    createdAt: null,
    updatedAt: null,
    createdBy: 'admin-uid',
    updatedBy: 'admin-uid',
    archivedAt: null,
    schemaVersion: 1 as const,
  },
] as const

function authContext(
  role: AuthRole = 'admin',
  overrides: Partial<AuthContextValue> = {},
): AuthContextValue {
  return {
    status: 'authenticated',
    user: {
      uid: `${role}-uid`,
      displayName: `Synthetic ${role}`,
      role,
      active: true,
    },
    firebaseUser: null,
    error: null,
    login: vi.fn(() => Promise.resolve()),
    logout: vi.fn(() => Promise.resolve()),
    ...overrides,
  }
}

function renderRoute(route: string, context: AuthContextValue = authContext()) {
  cleanup()
  userServiceMocks.listManagedUsers.mockResolvedValue({
    users: syntheticUsers,
    page: 1,
    pageSize: 5,
    total: syntheticUsers.length,
    hasNextPage: false,
  })
  userServiceMocks.createManagedUser.mockResolvedValue(syntheticUsers[1])
  userServiceMocks.updateManagedUserProfile.mockResolvedValue(syntheticUsers[1])
  userServiceMocks.changeManagedUserRole.mockResolvedValue(syntheticUsers[1])
  userServiceMocks.setManagedUserStatus.mockResolvedValue(syntheticUsers[1])
  patientServiceMocks.listManagedPatients.mockResolvedValue({
    patients: syntheticPatients,
    page: 1,
    pageSize: 8,
    total: syntheticPatients.length,
    hasNextPage: false,
  })
  patientServiceMocks.getManagedPatient.mockResolvedValue(syntheticPatients[0])
  patientServiceMocks.createManagedPatient.mockResolvedValue(
    syntheticPatients[0],
  )
  patientServiceMocks.updateManagedPatient.mockResolvedValue(
    syntheticPatients[0],
  )
  patientServiceMocks.archiveManagedPatient.mockResolvedValue(
    syntheticPatients[0],
  )
  vitalServiceMocks.getLatestVitalSigns.mockResolvedValue({
    latestReadingId: 'reading-1',
    patientId: 'synthetic-patient-1',
    patientNumber: 'SYN-TEST-1001',
    heartRateBpm: 72,
    temperatureC: 36.8,
    oxygenSaturationPct: 98,
    systolicBloodPressureMmHg: 120,
    diastolicBloodPressureMmHg: 80,
    recordedAt: null,
    recordedBy: 'nurse-uid',
    recordedByRole: 'nurse',
    readingStatus: 'valid',
  })
  vitalServiceMocks.listPatientVitalSigns.mockResolvedValue({
    readings: [],
    page: 1,
    pageSize: 10,
    total: 0,
    hasNextPage: false,
  })
  vitalServiceMocks.recordVitalSigns.mockResolvedValue({
    id: 'reading-1',
    patientId: 'synthetic-patient-1',
    patientNumber: 'SYN-TEST-1001',
  })
  alertServiceMocks.listAlerts.mockResolvedValue({
    alerts: [
      {
        id: 'alert-1',
        patientId: 'synthetic-patient-1',
        patientNumber: 'SYN-TEST-1001',
        vitalSignReadingId: 'reading-1',
        ruleCode: 'LOW_OXYGEN',
        ruleVersion: 'DEMO_ALERT_RULES_V1',
        severity: 'critical',
        title: 'Low oxygen saturation',
        safeMessage: 'Synthetic demonstration threshold matched.',
        observedValue: 88,
        unit: '%',
        status: 'new',
        createdAt: null,
        resolutionNote: null,
      },
    ],
    page: 1,
    pageSize: 10,
    total: 1,
    hasNextPage: false,
  })
  alertServiceMocks.acknowledgeAlert.mockResolvedValue({
    id: 'alert-1',
    status: 'acknowledged',
  })
  alertServiceMocks.resolveAlert.mockResolvedValue({
    id: 'alert-1',
    status: 'resolved',
  })
  reportServiceMocks.getReportCatalog.mockResolvedValue({
    generatedForRole: 'admin',
    reports: [
      {
        type: 'operational_monitoring_summary',
        title: 'Operational Monitoring Summary',
        purpose: 'Synthetic operational metrics.',
        allowedRoles: ['admin', 'doctor', 'nurse'],
        requiredFilters: ['range'],
        filterDefinitions: [],
        syntheticOnly: true,
      },
    ],
  })

  return render(
    <AuthContext.Provider value={context}>
      <MemoryRouter initialEntries={[route]}>
        <App />
      </MemoryRouter>
    </AuthContext.Provider>,
  )
}

describe('App authentication shell', () => {
  afterEach(() => {
    vi.clearAllMocks()
  })

  it('shows the login form for unauthenticated users', () => {
    renderRoute(
      '/login',
      authContext('admin', { status: 'unauthenticated', user: null }),
    )

    expect(screen.getByRole('heading', { name: 'Sign in' })).toBeInTheDocument()
    expect(screen.queryByText('Register')).not.toBeInTheDocument()
  })

  it('shows a safe message for invalid credentials', async () => {
    const user = userEvent.setup()
    const error = new Error('auth/invalid-credential')
    const login = vi.fn(() => Promise.reject(error))
    renderRoute(
      '/login',
      authContext('admin', {
        status: 'unauthenticated',
        user: null,
        login,
      }),
    )

    await user.type(screen.getByLabelText('Email'), 'bad@example.local')
    await user.type(screen.getByLabelText('Password'), 'wrong-password')
    await user.click(screen.getByRole('button', { name: 'Sign in' }))

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'The email or password is incorrect.',
    )
  })

  it('does not render protected content while auth is loading', () => {
    renderRoute(
      '/dashboard',
      authContext('admin', { status: 'loading', user: null }),
    )

    expect(screen.getByText('Checking secure session...')).toBeInTheDocument()
    expect(
      screen.queryByRole('heading', { name: 'Dashboard' }),
    ).not.toBeInTheDocument()
  })

  it('redirects unauthenticated protected routes to login', () => {
    renderRoute(
      '/users',
      authContext('admin', { status: 'unauthenticated', user: null }),
    )

    expect(screen.getByRole('heading', { name: 'Sign in' })).toBeInTheDocument()
  })

  it('allows admins to access user management and system status', async () => {
    renderRoute('/users')

    expect(
      screen.getByRole('heading', { name: 'User Management' }),
    ).toBeInTheDocument()
    expect(await screen.findByText('Synthetic Admin')).toBeInTheDocument()

    renderRoute('/system-status')
    expect(
      screen.getByRole('heading', { name: 'System Status' }),
    ).toBeInTheDocument()
    expect(await screen.findByText('Reachable')).toBeInTheDocument()
  })

  it('shows the synthetic patient workflow to active staff', async () => {
    renderRoute('/patients', authContext('nurse'))

    expect(
      screen.getByRole('heading', { name: 'Patients' }),
    ).toBeInTheDocument()
    expect(
      await screen.findByText('Synthetic Test Patient'),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'Add Patient' }),
    ).toBeInTheDocument()

    renderRoute('/patients/synthetic-patient-1', authContext('doctor'))
    expect(
      await screen.findByRole('heading', { name: 'Synthetic Test Patient' }),
    ).toBeInTheDocument()
  })

  it('renders the vital-sign workflow with role-aware recording controls', async () => {
    renderRoute(
      '/vital-signs?patientId=synthetic-patient-1',
      authContext('nurse'),
    )

    expect(
      screen.getByRole('heading', { name: 'Vital Signs' }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'Record Reading' }),
    ).toBeInTheDocument()
    expect(await screen.findByText('72 bpm')).toBeInTheDocument()

    renderRoute(
      '/vital-signs?patientId=synthetic-patient-1',
      authContext('doctor'),
    )
    expect(
      screen.queryByRole('button', { name: 'Record Reading' }),
    ).not.toBeInTheDocument()
  })

  it('renders synthetic demonstration alerts with role-aware resolution', async () => {
    renderRoute('/alerts', authContext('nurse'))
    expect(screen.getByRole('heading', { name: 'Alerts' })).toBeInTheDocument()
    expect(await screen.findByText('LOW_OXYGEN')).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'Acknowledge' }),
    ).toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: 'Resolve' }),
    ).not.toBeInTheDocument()

    renderRoute('/alerts', authContext('doctor'))
    expect(
      await screen.findByRole('button', { name: 'Resolve' }),
    ).toBeInTheDocument()
  })

  it('blocks doctor and nurse users from admin-only routes', () => {
    renderRoute('/users', authContext('doctor'))
    expect(
      screen.getByRole('heading', { name: 'Unauthorized' }),
    ).toBeInTheDocument()

    renderRoute('/system-status', authContext('nurse'))
    expect(
      screen.getByRole('heading', { name: 'Unauthorized' }),
    ).toBeInTheDocument()
  })

  it('filters user management results through the callable service', async () => {
    const user = userEvent.setup()
    renderRoute('/users')

    await screen.findByText('Synthetic Admin')
    await user.type(screen.getByLabelText('Search'), 'doctor')
    await user.selectOptions(screen.getByLabelText('Role'), 'doctor')
    await user.selectOptions(screen.getByLabelText('Status'), 'active')

    await waitFor(() =>
      expect(userServiceMocks.listManagedUsers).toHaveBeenLastCalledWith(
        expect.objectContaining({
          search: 'doctor',
          role: 'doctor',
          status: 'active',
          page: 1,
          pageSize: 5,
        }),
      ),
    )
  })

  it('validates temporary password confirmation before creating a user', async () => {
    const user = userEvent.setup()
    renderRoute('/users')

    await user.click(await screen.findByRole('button', { name: 'Add User' }))
    await user.type(screen.getByLabelText('Display name'), 'Synthetic Nurse')
    await user.type(
      screen.getByLabelText('Email'),
      'new.nurse@smart-hospital.local',
    )
    await user.type(
      screen.getByLabelText('Temporary password'),
      'StrongPass123',
    )
    await user.type(
      screen.getByLabelText('Confirm temporary password'),
      'DifferentPass123',
    )
    await user.click(screen.getByRole('button', { name: 'Create user' }))

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Temporary passwords must match.',
    )
    expect(userServiceMocks.createManagedUser).not.toHaveBeenCalled()
  })

  it('creates users without exposing the temporary password after submit', async () => {
    const user = userEvent.setup()
    renderRoute('/users')

    await user.click(await screen.findByRole('button', { name: 'Add User' }))
    await user.type(screen.getByLabelText('Display name'), 'Synthetic Nurse')
    await user.type(
      screen.getByLabelText('Email'),
      'new.nurse@smart-hospital.local',
    )
    await user.selectOptions(
      within(screen.getByRole('dialog')).getByLabelText('Role'),
      'nurse',
    )
    await user.type(
      screen.getByLabelText('Temporary password'),
      'StrongPass123',
    )
    await user.type(
      screen.getByLabelText('Confirm temporary password'),
      'StrongPass123',
    )
    await user.click(screen.getByRole('button', { name: 'Create user' }))

    await waitFor(() =>
      expect(userServiceMocks.createManagedUser).toHaveBeenCalledWith({
        displayName: 'Synthetic Nurse',
        email: 'new.nurse@smart-hospital.local',
        role: 'nurse',
        temporaryPassword: 'StrongPass123',
      }),
    )
    expect(
      screen.queryByLabelText('Temporary password'),
    ).not.toBeInTheDocument()
  })

  it('requires confirmation for role and status changes', async () => {
    const user = userEvent.setup()
    renderRoute('/users')

    await screen.findByText('Synthetic Doctor')
    await user.click(screen.getAllByRole('button', { name: 'Role' })[1])
    await user.selectOptions(screen.getByLabelText('New role'), 'nurse')
    await user.click(
      screen.getByRole('button', { name: 'Confirm role change' }),
    )

    await waitFor(() =>
      expect(userServiceMocks.changeManagedUserRole).toHaveBeenCalledWith({
        uid: 'doctor-uid',
        role: 'nurse',
      }),
    )

    await user.click(screen.getAllByRole('button', { name: 'Deactivate' })[1])
    await user.click(
      screen.getByRole('button', { name: 'Confirm deactivation' }),
    )

    await waitFor(() =>
      expect(userServiceMocks.setManagedUserStatus).toHaveBeenCalledWith({
        uid: 'doctor-uid',
        status: 'inactive',
      }),
    )
  })

  it('enforces doctor and nurse route differences', () => {
    renderRoute('/reports', authContext('doctor'))
    expect(screen.getByRole('heading', { name: 'Reports' })).toBeInTheDocument()

    renderRoute('/simulation', authContext('doctor'))
    expect(
      screen.getByRole('heading', { name: 'Simulation' }),
    ).toBeInTheDocument()

    renderRoute('/simulation', authContext('nurse'))
    expect(
      screen.getByRole('heading', { name: 'Simulation' }),
    ).toBeInTheDocument()

    renderRoute('/reports', authContext('nurse'))
    expect(screen.getByRole('heading', { name: 'Reports' })).toBeInTheDocument()
  })

  it('redirects inactive accounts away from protected pages', () => {
    renderRoute(
      '/dashboard',
      authContext('nurse', {
        status: 'inactive',
        user: {
          uid: 'inactive-uid',
          displayName: 'Synthetic Inactive Staff',
          role: 'nurse',
          active: false,
        },
      }),
    )

    expect(
      screen.getByRole('heading', { name: 'Account Inactive' }),
    ).toBeInTheDocument()
  })

  it('shows role-specific navigation and supports logout', async () => {
    const logout = vi.fn(() => Promise.resolve())
    const user = userEvent.setup()
    renderRoute('/dashboard', authContext('doctor', { logout }))

    expect(screen.getByRole('link', { name: 'Reports' })).toBeInTheDocument()
    expect(
      screen.queryByRole('link', { name: 'Users' }),
    ).not.toBeInTheDocument()
    expect(
      screen.queryByRole('link', { name: 'Simulation' }),
    ).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Logout' }))

    await waitFor(() => expect(logout).toHaveBeenCalledTimes(1))
  })

  it('supports accessible sidebar collapse and mobile drawer dismissal', async () => {
    const user = userEvent.setup()
    renderRoute('/dashboard', authContext('nurse'))

    const collapse = screen.getByRole('button', {
      name: 'Collapse navigation',
    })
    await user.click(collapse)
    expect(
      screen.getByRole('button', { name: 'Expand navigation' }),
    ).toBeInTheDocument()

    const mobileNavigation = screen.getByRole('button', {
      name: 'Open navigation',
    })
    await user.click(mobileNavigation)
    expect(mobileNavigation).toHaveAttribute('aria-expanded', 'true')
    await user.keyboard('{Escape}')
    expect(mobileNavigation).toHaveAttribute('aria-expanded', 'false')
  })

  it('renders a safe 404 state with a dashboard return path', () => {
    renderRoute('/missing-synthetic-route')

    expect(
      screen.getByRole('heading', { name: 'Page Not Found' }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('link', { name: 'Return to dashboard' }),
    ).toHaveAttribute('href', '/dashboard')
  })

  it('rejects invalid custom claims locally', () => {
    expect(() => parseAuthClaims({ role: 'manager', active: true })).toThrow(
      'AUTH_INVALID_ROLE',
    )
    expect(() => parseAuthClaims({ role: 'admin' })).toThrow(
      'AUTH_INVALID_ACTIVE_STATUS',
    )
  })
})
