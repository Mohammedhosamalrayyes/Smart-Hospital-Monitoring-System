import { httpsCallable } from 'firebase/functions'
import { functions } from '../config/firebase'
export type DashboardRange = '24h' | '7d' | '30d'
type CountMap = Record<string, number>
export type DashboardOverview = {
  generatedAt: string
  role: 'admin' | 'doctor' | 'nurse'
  dateRange: DashboardRange
  patients: { active: number; archived: number; byStatus: CountMap }
  alerts: {
    active: number
    new: number
    acknowledged: number
    resolved: number
    critical: number
    bySeverity: CountMap
  }
  vitals: { readingsInRange: number; bySource: CountMap }
  simulations: { running: number; completed: number; stopped: number }
  users?: { active: number; admins: number; doctors: number; nurses: number }
}
export async function getDashboardOverview(range: DashboardRange) {
  return (
    await httpsCallable<{ range: DashboardRange }, DashboardOverview>(
      functions,
      'getDashboardOverviewCallable',
    )({ range })
  ).data
}
