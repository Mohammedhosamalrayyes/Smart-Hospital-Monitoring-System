import { describe, expect, it } from 'vitest'
import { getDashboardTrends } from './dashboardManagement.js'

describe('dashboard validation', () => {
  it('rejects unsupported ranges before returning trends', () => {
    expect(() => getDashboardTrends(null, { range: 'all' })).toThrow('Sign in')
  })
})
