import { describe, expect, it } from 'vitest'
import { evaluateVitalSigns } from '../alerts/evaluateVitalSigns.js'
import { generateScenarioReading } from './simulationScenarios.js'

describe('simulation scenarios', () => {
  it('is deterministic and remains inside vital validation bounds', () => {
    expect(generateScenarioReading('normal', 42, 1)).toEqual(
      generateScenarioReading('normal', 42, 1),
    )
    for (const mode of [
      'normal',
      'fever',
      'low_oxygen',
      'tachycardia',
      'bradycardia',
      'hypertension',
      'hypotension',
      'mixed_critical',
      'random',
    ] as const) {
      const value = generateScenarioReading(mode, 42, 1)
      expect(value.heartRateBpm).toBeGreaterThanOrEqual(20)
      expect(value.heartRateBpm).toBeLessThanOrEqual(220)
      expect(value.temperatureC).toBeGreaterThanOrEqual(30)
      expect(value.temperatureC).toBeLessThanOrEqual(45)
    }
  })
  it('uses existing alert rules for low oxygen and mixed critical scenarios', () => {
    const low = generateScenarioReading('low_oxygen', 42, 1)
    expect(
      evaluateVitalSigns({
        id: 'x',
        patientId: 'p',
        patientNumber: 'SYN-X',
        ...low,
        isSynthetic: true,
        readingStatus: 'valid',
      }).map((a) => a.ruleCode),
    ).toContain('LOW_OXYGEN')
    const mixed = generateScenarioReading('mixed_critical', 42, 1)
    expect(
      evaluateVitalSigns({
        id: 'x',
        patientId: 'p',
        patientNumber: 'SYN-X',
        ...mixed,
        isSynthetic: true,
        readingStatus: 'valid',
      }).length,
    ).toBeGreaterThan(1)
  })
})
