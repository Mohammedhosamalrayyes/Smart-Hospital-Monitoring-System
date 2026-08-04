import { describe, expect, it } from 'vitest'
import {
  parseCreatePatientInput,
  parsePatientListInput,
  parseUpdatePatientInput,
} from './patientValidation.js'

const patient = {
  syntheticPatientCode: 'syn-demo-1001',
  displayName: 'Synthetic Demo Patient',
  ageBand: 'adult',
  ward: 'General Ward',
  bedNumber: 'A-01',
  status: 'stable',
  assignedDoctorUid: null,
  assignedNurseUid: null,
  diagnosisSummary: 'Synthetic observation only.',
}

describe('patient validation', () => {
  it('normalizes a safe synthetic patient record', () => {
    expect(parseCreatePatientInput(patient)).toMatchObject({
      syntheticPatientCode: 'SYN-DEMO-1001',
      displayName: 'Synthetic Demo Patient',
    })
  })

  it('rejects non-synthetic data and unknown fields', () => {
    expect(() =>
      parseCreatePatientInput({ ...patient, displayName: 'Patient Name' }),
    ).toThrow('Synthetic')
    expect(() =>
      parseCreatePatientInput({ ...patient, nationalId: 'not-allowed' }),
    ).toThrow('not allowed')
  })

  it('validates update IDs and list filters', () => {
    expect(
      parseUpdatePatientInput({ id: 'patient-12345', ...patient }).id,
    ).toBe('patient-12345')
    expect(
      parsePatientListInput({
        search: ' synthetic ',
        status: 'stable',
        page: 1,
        pageSize: 10,
      }),
    ).toMatchObject({ search: 'synthetic', status: 'stable' })
    expect(
      parsePatientListInput({
        search: '',
        status: 'all',
        ward: '',
        page: 1,
        pageSize: 10,
      }),
    ).toMatchObject({ search: '', status: 'all' })
  })
})
