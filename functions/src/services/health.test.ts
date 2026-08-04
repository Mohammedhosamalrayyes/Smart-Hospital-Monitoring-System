import { describe, expect, it } from 'vitest'
import { createHealthCheck, isSafeHealthPayload } from './health.js'

describe('health service', () => {
  it('returns the expected health-check structure', () => {
    const health = createHealthCheck(new Date('2026-01-01T00:00:00.000Z'))

    expect(health).toEqual({
      status: 'ok',
      service: 'smart-hospital-functions',
      environment: 'local',
      timestamp: '2026-01-01T00:00:00.000Z',
      version: '1.0.0',
    })
  })

  it('returns a valid ISO timestamp', () => {
    const health = createHealthCheck()

    expect(Number.isNaN(Date.parse(health.timestamp))).toBe(false)
  })

  it('does not expose sensitive fields', () => {
    const health = createHealthCheck()

    expect(isSafeHealthPayload(health)).toBe(true)
    expect(health).not.toHaveProperty('secret')
    expect(health).not.toHaveProperty('token')
    expect(health).not.toHaveProperty('env')
  })

  it('detects unsafe payload keys', () => {
    expect(isSafeHealthPayload({ status: 'ok', token: 'hidden' })).toBe(false)
  })
})
