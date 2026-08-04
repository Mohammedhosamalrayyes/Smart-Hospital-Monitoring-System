import { useEffect, useState } from 'react'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import {
  faBars,
  faChevronLeft,
  faChevronRight,
  faCircleCheck,
  faHospital,
  faRightFromBracket,
} from '@fortawesome/free-solid-svg-icons'
import { NavLink, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import './App.css'
import { RequireAuth } from './auth/RequireAuth'
import { RequireRole } from './auth/RequireRole'
import { getRoleLabel, type AuthRole } from './auth/authTypes'
import { navigationItems } from './auth/routePermissions'
import { useAuth } from './auth/useAuth'
import { AccountInactivePage, UnauthorizedPage } from './pages/AuthStatusPages'
import { LoginPage } from './pages/LoginPage'
import { SystemStatusPage } from './pages/SystemStatusPage'
import { UserManagementPage } from './pages/UserManagementPage'
import { PatientDetailsPage } from './pages/PatientDetailsPage'
import { PatientManagementPage } from './pages/PatientManagementPage'
import { VitalSignsPage } from './pages/VitalSignsPage'
import { AlertsPage } from './pages/AlertsPage'
import { SimulationPage } from './pages/SimulationPage'
import { DashboardPage } from './pages/DashboardPage'
import { ReportsPage } from './pages/ReportsPage'
import { ToastProvider } from './ui/ToastProvider'

const moduleDescriptions: Record<string, string> = {
  Dashboard: 'Operational overview, trends, and staff workload summaries.',
  Patients: 'Synthetic patient registry and assignment workflows.',
  'Patient Details': 'Detailed synthetic patient overview and care timeline.',
  'Vital Signs': 'Synthetic vital-sign monitoring and trend review.',
  Alerts: 'Alert queue and acknowledgement workflows.',
  Simulation: 'Synthetic reading generator controls and scenarios.',
  Reports: 'Secure synthetic reports and server-generated PDF export.',
  Users: 'Admin-managed Doctor and Nurse accounts.',
  Settings: 'Local system settings and configuration policies.',
}

const pageContext: Record<string, { title: string; description: string }> = {
  '/dashboard': {
    title: 'Clinical command center',
    description: 'Live synthetic monitoring overview and operational context.',
  },
  '/patients': {
    title: 'Patient directory',
    description: 'Synthetic patient monitoring records and secure workflows.',
  },
  '/vital-signs': {
    title: 'Vital signs',
    description: 'Latest synthetic readings and demonstration thresholds.',
  },
  '/alerts': {
    title: 'Alert center',
    description:
      'Prioritized synthetic monitoring alerts and lifecycle actions.',
  },
  '/simulation': {
    title: 'Simulation studio',
    description: 'Controlled synthetic monitoring scenarios only.',
  },
  '/reports': {
    title: 'Reports workspace',
    description: 'Bounded previews and secure server-generated PDF exports.',
  },
  '/users': {
    title: 'User management',
    description: 'Administrator-only account lifecycle controls.',
  },
  '/system-status': {
    title: 'System status',
    description: 'Local emulator health and development environment signals.',
  },
}

function PlaceholderPage({
  title,
  description = moduleDescriptions[title],
}: {
  title: string
  description?: string
}) {
  return (
    <section className="page-panel" aria-labelledby="page-title">
      <p className="eyebrow">Planned for a future phase</p>
      <h1 id="page-title">{title}</h1>
      <p>{description}</p>
      <div className="notice" role="note">
        This foundation contains no real patient data and no medical business
        logic.
      </div>
    </section>
  )
}

function NotFoundPage() {
  return (
    <section className="page-panel" aria-labelledby="page-title">
      <p className="eyebrow">404</p>
      <h1 id="page-title">Page Not Found</h1>
      <p>The requested local route is not part of the current foundation.</p>
      <NavLink className="button-link" to="/dashboard">
        Return to dashboard
      </NavLink>
    </section>
  )
}

function ProtectedPage({
  title,
  allowedRoles,
}: {
  title: string
  allowedRoles: readonly AuthRole[]
}) {
  return (
    <RequireAuth>
      <RequireRole allowedRoles={allowedRoles}>
        <PlaceholderPage title={title} />
      </RequireRole>
    </RequireAuth>
  )
}

function UserMenu() {
  const auth = useAuth()

  if (auth.status !== 'authenticated' || !auth.user) {
    return null
  }

  return (
    <div className="user-menu" aria-label="Signed-in user">
      <span className="user-avatar" aria-hidden="true">
        {auth.user.displayName.slice(0, 1).toUpperCase()}
      </span>
      <span>
        <strong>{auth.user.displayName}</strong>
        <small>{getRoleLabel(auth.user.role)}</small>
      </span>
      <button
        type="button"
        className="icon-button"
        aria-label="Logout"
        title="Logout"
        onClick={() => void auth.logout()}
      >
        <FontAwesomeIcon icon={faRightFromBracket} aria-hidden="true" />
      </button>
    </div>
  )
}

function AppShell() {
  const auth = useAuth()
  const location = useLocation()
  const currentUser = auth.status === 'authenticated' ? auth.user : null
  const [isCollapsed, setIsCollapsed] = useState(false)
  const [isMobileNavigationOpen, setIsMobileNavigationOpen] = useState(false)
  const visibleNavigation = currentUser
    ? navigationItems.filter((item) =>
        item.allowedRoles.includes(currentUser.role),
      )
    : []
  const context =
    pageContext[location.pathname] ??
    (location.pathname.startsWith('/patients/')
      ? {
          title: 'Patient context',
          description:
            'Synthetic patient monitoring record and recent context.',
        }
      : {
          title: 'Smart Clinical Command Center',
          description: 'Synthetic development environment.',
        })

  useEffect(() => {
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setIsMobileNavigationOpen(false)
    }
    window.addEventListener('keydown', closeOnEscape)
    return () => window.removeEventListener('keydown', closeOnEscape)
  }, [])

  useEffect(() => {
    setIsMobileNavigationOpen(false)
  }, [location.pathname])

  return (
    <div className={`app-shell${isCollapsed ? ' sidebar-collapsed' : ''}`}>
      <a className="skip-link" href="#main-content">
        Skip to main content
      </a>

      <button
        type="button"
        className={`mobile-nav-scrim${isMobileNavigationOpen ? ' is-open' : ''}`}
        aria-label="Close navigation"
        onClick={() => setIsMobileNavigationOpen(false)}
      />

      <aside
        className={`sidebar${isMobileNavigationOpen ? ' mobile-open' : ''}`}
        aria-label="Primary"
      >
        <div className="brand-row">
          <div className="brand" aria-label="Smart Hospital Monitoring System">
            <span className="brand-mark" aria-hidden="true">
              <FontAwesomeIcon icon={faHospital} />
            </span>
            <span className="brand-copy">
              <strong>Smart Hospital</strong>
              <small>Clinical Command Center</small>
            </span>
          </div>
          <button
            type="button"
            className="sidebar-toggle"
            aria-label={
              isCollapsed ? 'Expand navigation' : 'Collapse navigation'
            }
            title={isCollapsed ? 'Expand navigation' : 'Collapse navigation'}
            onClick={() => setIsCollapsed((current) => !current)}
          >
            <FontAwesomeIcon
              icon={isCollapsed ? faChevronRight : faChevronLeft}
              aria-hidden="true"
            />
          </button>
        </div>
        <p className="sidebar-label">Workspace</p>
        <nav className="nav-list" aria-label="Primary">
          {visibleNavigation.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              title={isCollapsed ? item.label : undefined}
              onClick={() => setIsMobileNavigationOpen(false)}
            >
              <span className="nav-icon" aria-hidden="true">
                <FontAwesomeIcon icon={item.icon} fixedWidth />
              </span>
              <span className="nav-label">{item.label}</span>
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-footer">
          <span className="presence-dot" aria-hidden="true" />
          <span className="nav-label">Local synthetic mode</span>
        </div>
      </aside>

      <div className="content-shell">
        <header className="topbar">
          <div className="topbar-context">
            <button
              type="button"
              className="mobile-nav-toggle"
              aria-label="Open navigation"
              aria-expanded={isMobileNavigationOpen}
              onClick={() => setIsMobileNavigationOpen(true)}
            >
              <FontAwesomeIcon icon={faBars} aria-hidden="true" />
            </button>
            <div>
              <p className="breadcrumb">Clinical workspace / {context.title}</p>
              <h1 className="topbar-title">{context.title}</h1>
              <p className="topbar-description">{context.description}</p>
            </div>
          </div>
          <div className="topbar-actions">
            <span className="environment-badge">
              <FontAwesomeIcon icon={faCircleCheck} aria-hidden="true" /> Local
              synthetic data
            </span>
            <UserMenu />
          </div>
        </header>

        <main id="main-content" className="main-content">
          <Routes>
            <Route path="/" element={<Navigate to="/dashboard" replace />} />
            <Route
              path="/dashboard"
              element={
                <RequireAuth>
                  <RequireRole allowedRoles={['admin', 'doctor', 'nurse']}>
                    <DashboardPage />
                  </RequireRole>
                </RequireAuth>
              }
            />
            <Route
              path="/patients"
              element={
                <RequireAuth>
                  <RequireRole allowedRoles={['admin', 'doctor', 'nurse']}>
                    <PatientManagementPage />
                  </RequireRole>
                </RequireAuth>
              }
            />
            <Route
              path="/patients/:patientId"
              element={
                <RequireAuth>
                  <RequireRole allowedRoles={['admin', 'doctor', 'nurse']}>
                    <PatientDetailsPage />
                  </RequireRole>
                </RequireAuth>
              }
            />
            <Route
              path="/vital-signs"
              element={
                <RequireAuth>
                  <RequireRole allowedRoles={['admin', 'doctor', 'nurse']}>
                    <VitalSignsPage />
                  </RequireRole>
                </RequireAuth>
              }
            />
            <Route
              path="/alerts"
              element={
                <RequireAuth>
                  <RequireRole allowedRoles={['admin', 'doctor', 'nurse']}>
                    <AlertsPage />
                  </RequireRole>
                </RequireAuth>
              }
            />
            <Route
              path="/settings"
              element={
                <ProtectedPage
                  title="Settings"
                  allowedRoles={['admin', 'doctor', 'nurse']}
                />
              }
            />
            <Route
              path="/users"
              element={
                <RequireAuth>
                  <RequireRole allowedRoles={['admin']}>
                    <UserManagementPage />
                  </RequireRole>
                </RequireAuth>
              }
            />
            <Route
              path="/system-status"
              element={
                <RequireAuth>
                  <RequireRole allowedRoles={['admin']}>
                    <SystemStatusPage />
                  </RequireRole>
                </RequireAuth>
              }
            />
            <Route
              path="/reports"
              element={
                <RequireAuth>
                  <RequireRole allowedRoles={['admin', 'doctor', 'nurse']}>
                    <ReportsPage />
                  </RequireRole>
                </RequireAuth>
              }
            />
            <Route
              path="/simulation"
              element={
                <RequireAuth>
                  <RequireRole allowedRoles={['admin', 'doctor', 'nurse']}>
                    <SimulationPage />
                  </RequireRole>
                </RequireAuth>
              }
            />
            <Route
              path="/unauthorized"
              element={
                <RequireAuth>
                  <UnauthorizedPage />
                </RequireAuth>
              }
            />
            <Route path="/account-inactive" element={<AccountInactivePage />} />
            <Route path="/not-found" element={<NotFoundPage />} />
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </main>
      </div>
    </div>
  )
}

function App() {
  return (
    <ToastProvider>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/*" element={<AppShell />} />
      </Routes>
    </ToastProvider>
  )
}

export default App
