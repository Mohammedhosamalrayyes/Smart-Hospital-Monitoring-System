import { describe, expect, it } from 'vitest'
import { ALERT_RULE_VERSION } from './alertTypes.js'
import { evaluateVitalSigns } from './evaluateVitalSigns.js'

const reading = {
  id: 'reading-1',
  patientId: 'patient-1',
  patientNumber: 'SYN-TEST-1001',
  heartRateBpm: 72,
  temperatureC: 36.8,
  oxygenSaturationPct: 98,
  systolicBloodPressureMmHg: 120,
  diastolicBloodPressureMmHg: 80,
  isSynthetic: true,
  readingStatus: 'valid' as const,
}

describe('demonstration alert rules', () => {
  it('does not create alerts for a normal synthetic demonstration reading', () => {
    expect(evaluateVitalSigns(reading)).toEqual([])
  })

  it('evaluates the central low-oxygen rule with neutral metadata', () => {
    const alert = evaluateVitalSigns({
      ...reading,
      oxygenSaturationPct: 89,
    })[0]!
    expect(ALERT_RULE_VERSION).toBe('DEMO_ALERT_RULES_V1')
    expect(alert).toMatchObject({
      ruleCode: 'LOW_OXYGEN',
      severity: 'critical',
      observedValue: 89,
      unit: '%',
    })
    expect(alert.safeMessage).not.toMatch(/diagnos|treatment/i)
  })

  it('allows multiple independent rule matches and ignores voided readings', () => {
    const alerts = evaluateVitalSigns({
      ...reading,
      oxygenSaturationPct: 88,
      heartRateBpm: 130,
      systolicBloodPressureMmHg: 185,
    })
    expect(alerts.map((alert) => alert.ruleCode)).toEqual(
      expect.arrayContaining([
        'LOW_OXYGEN',
        'HIGH_HEART_RATE',
        'HIGH_BLOOD_PRESSURE',
      ]),
    )
    expect(evaluateVitalSigns({ ...reading, readingStatus: 'voided' })).toEqual(
      [],
    )
  })
})
