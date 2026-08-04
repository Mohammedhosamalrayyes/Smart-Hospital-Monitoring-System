import type { AuthRole } from '../auth/authTypes.js'
import type { ReportCatalogEntry, ReportType } from './reportTypes.js'

const allStaff: AuthRole[] = ['admin', 'doctor', 'nurse']
const rangeOptions = [
  { value: 'last_24_hours', label: 'Last 24 hours' },
  { value: 'last_7_days', label: 'Last 7 days' },
  { value: 'last_30_days', label: 'Last 30 days' },
]

const entries: ReportCatalogEntry[] = [
  {
    type: 'patient_monitoring_summary',
    title: 'Patient Monitoring Summary',
    purpose:
      'Summarizes one synthetic patient, recent readings, alerts, and simulation activity.',
    allowedRoles: allStaff,
    requiredFilters: ['patientId', 'range'],
    filterDefinitions: [
      {
        name: 'patientId',
        label: 'Synthetic patient',
        type: 'patient',
        required: true,
      },
      {
        name: 'range',
        label: 'Date range',
        type: 'select',
        required: true,
        options: rangeOptions,
      },
    ],
    syntheticOnly: true,
  },
  {
    type: 'vital_signs_history',
    title: 'Vital Signs History',
    purpose:
      'Lists bounded synthetic vital-sign readings for one patient and date range.',
    allowedRoles: allStaff,
    requiredFilters: ['patientId', 'range'],
    filterDefinitions: [
      {
        name: 'patientId',
        label: 'Synthetic patient',
        type: 'patient',
        required: true,
      },
      {
        name: 'range',
        label: 'Date range',
        type: 'select',
        required: true,
        options: rangeOptions,
      },
      {
        name: 'source',
        label: 'Reading source',
        type: 'select',
        required: false,
        options: [
          { value: 'all', label: 'All sources' },
          { value: 'manual', label: 'Manual' },
          { value: 'simulation', label: 'Simulation' },
        ],
      },
      {
        name: 'readingStatus',
        label: 'Reading status',
        type: 'select',
        required: false,
        options: [
          { value: 'all', label: 'All statuses' },
          { value: 'valid', label: 'Valid' },
          { value: 'voided', label: 'Voided' },
        ],
      },
    ],
    syntheticOnly: true,
  },
  {
    type: 'alerts_report',
    title: 'Alerts Report',
    purpose:
      'Lists bounded synthetic demonstration alerts with optional safe filters.',
    allowedRoles: allStaff,
    requiredFilters: ['range'],
    filterDefinitions: [
      {
        name: 'patientId',
        label: 'Synthetic patient',
        type: 'patient',
        required: false,
      },
      {
        name: 'range',
        label: 'Date range',
        type: 'select',
        required: true,
        options: rangeOptions,
      },
      {
        name: 'severity',
        label: 'Severity',
        type: 'select',
        required: false,
        options: ['all', 'low', 'medium', 'high', 'critical'].map((value) => ({
          value,
          label: value === 'all' ? 'All severities' : value,
        })),
      },
      {
        name: 'status',
        label: 'Lifecycle status',
        type: 'select',
        required: false,
        options: ['all', 'new', 'acknowledged', 'resolved'].map((value) => ({
          value,
          label: value === 'all' ? 'All statuses' : value,
        })),
      },
    ],
    syntheticOnly: true,
  },
  {
    type: 'operational_monitoring_summary',
    title: 'Operational Monitoring Summary',
    purpose:
      'Summarizes bounded operational metrics using the Phase 9 dashboard definitions.',
    allowedRoles: allStaff,
    requiredFilters: ['range'],
    filterDefinitions: [
      {
        name: 'range',
        label: 'Dashboard range',
        type: 'select',
        required: true,
        options: rangeOptions,
      },
    ],
    syntheticOnly: true,
  },
]

export function getCatalogForRole(role: AuthRole) {
  return entries
    .filter((entry) => entry.allowedRoles.includes(role))
    .map((entry) => ({
      ...entry,
      allowedRoles: [...entry.allowedRoles],
      requiredFilters: [...entry.requiredFilters],
      filterDefinitions: entry.filterDefinitions.map((filter) => ({
        ...filter,
        options: filter.options?.map((option) => ({ ...option })),
      })),
    }))
}

export function reportTitle(type: ReportType) {
  const entry = entries.find((candidate) => candidate.type === type)
  if (!entry) throw new Error('Unknown report type.')
  return entry.title
}

export function roleCanAccessReport(role: AuthRole, type: ReportType) {
  return entries.some(
    (entry) => entry.type === type && entry.allowedRoles.includes(role),
  )
}
