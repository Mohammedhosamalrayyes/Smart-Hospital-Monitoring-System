import type { AuthRole } from './authTypes'
import {
  faBell,
  faChartLine,
  faFileLines,
  faGear,
  faHeartPulse,
  faPeopleGroup,
  faStethoscope,
  faUserGear,
  faWaveSquare,
} from '@fortawesome/free-solid-svg-icons'
import type { IconDefinition } from '@fortawesome/fontawesome-svg-core'

export type RoutePermission = {
  pattern: string
  label?: string
  allowedRoles: readonly AuthRole[] | 'public'
}

export type NavigationItem = {
  to: string
  label: string
  icon: IconDefinition
  allowedRoles: readonly AuthRole[]
}

export const allRoles: readonly AuthRole[] = ['admin', 'doctor', 'nurse']

export const routePermissions: readonly RoutePermission[] = [
  { pattern: '/login', allowedRoles: 'public' },
  { pattern: '/dashboard', allowedRoles: allRoles },
  { pattern: '/patients', allowedRoles: allRoles },
  { pattern: '/patients/:patientId', allowedRoles: allRoles },
  { pattern: '/vital-signs', allowedRoles: allRoles },
  { pattern: '/alerts', allowedRoles: allRoles },
  { pattern: '/settings', allowedRoles: allRoles },
  { pattern: '/users', allowedRoles: ['admin'] },
  { pattern: '/system-status', allowedRoles: ['admin'] },
  { pattern: '/reports', allowedRoles: allRoles },
  { pattern: '/simulation', allowedRoles: ['admin', 'nurse'] },
  { pattern: '/unauthorized', allowedRoles: allRoles },
  { pattern: '/account-inactive', allowedRoles: allRoles },
  { pattern: '/not-found', allowedRoles: 'public' },
]

export const navigationItems: readonly NavigationItem[] = [
  {
    to: '/dashboard',
    label: 'Dashboard',
    icon: faChartLine,
    allowedRoles: allRoles,
  },
  {
    to: '/patients',
    label: 'Patients',
    icon: faPeopleGroup,
    allowedRoles: allRoles,
  },
  {
    to: '/vital-signs',
    label: 'Vital Signs',
    icon: faHeartPulse,
    allowedRoles: allRoles,
  },
  { to: '/alerts', label: 'Alerts', icon: faBell, allowedRoles: allRoles },
  {
    to: '/simulation',
    label: 'Simulation',
    icon: faWaveSquare,
    allowedRoles: ['admin', 'nurse'],
  },
  {
    to: '/reports',
    label: 'Reports',
    icon: faFileLines,
    allowedRoles: allRoles,
  },
  { to: '/users', label: 'Users', icon: faUserGear, allowedRoles: ['admin'] },
  { to: '/settings', label: 'Settings', icon: faGear, allowedRoles: allRoles },
  {
    to: '/system-status',
    label: 'System Status',
    icon: faStethoscope,
    allowedRoles: ['admin'],
  },
]

function matchRoute(pattern: string, path: string) {
  if (pattern.includes(':')) {
    const patternParts = pattern.split('/')
    const pathParts = path.split('/')

    return (
      patternParts.length === pathParts.length &&
      patternParts.every(
        (part, index) => part.startsWith(':') || part === pathParts[index],
      )
    )
  }

  return pattern === path
}

export function getRoutePermission(path: string) {
  return routePermissions.find((permission) =>
    matchRoute(permission.pattern, path),
  )
}

export function canAccessRoute(path: string, role: AuthRole | null) {
  const permission = getRoutePermission(path)

  if (!permission) {
    return false
  }

  if (permission.allowedRoles === 'public') {
    return true
  }

  return Boolean(role && permission.allowedRoles.includes(role))
}
