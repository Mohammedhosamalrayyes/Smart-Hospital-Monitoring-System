import { describe, expect, it } from 'vitest'
import { parseVitalInput, parseVitalList } from './vitalSignValidation.js'

const reading = {
  patientId: 'patient-12345',
  heartRateBpm: 72,
  temperatureC: 36.8,
  oxygenSaturationPct: 98,
  systolicBloodPressureMmHg: 120,
  diastolicBloodPressureMmHg: 80,
  note: '  Synthetic training reading.  ',
}

describe('vital-sign validation', () => {
  it('normalizes a supported manual synthetic reading', () => {
    expect(parseVitalInput(reading)).toEqual({
      ...reading,
      note: 'Synthetic training reading.',
    })
  })

  it('rejects unsupported fields and impossible technical values', () => {
    expect(() => parseVitalInput({ ...reading, source: 'device' })).toThrow(
      'unsupported',
    )
    expect(() => parseVitalInput({ ...reading, heartRateBpm: 221 })).toThrow(
      'Heart rate',
    )
    expect(() =>
      parseVitalInput({
        ...reading,
        systolicBloodPressureMmHg: 80,
        diastolicBloodPressureMmHg: 80,
      }),
    ).toThrow('Systolic')
  })

  it('validates paginated, patient-scoped history filters', () => {
    expect(
      parseVitalList({
        patientId: 'patient-12345',
        status: 'valid',
        page: 2,
        pageSize: 10,
      }),
    ).toMatchObject({
      patientId: 'patient-12345',
      status: 'valid',
      page: 2,
      pageSize: 10,
    })
    expect(() =>
      parseVitalList({ patientId: 'patient-12345', page: 0 }),
    ).toThrow('Page')
  })
})
