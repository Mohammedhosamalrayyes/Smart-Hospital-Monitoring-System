import { describe, expect, it } from 'vitest'
import {
  parseChangeUserRoleInput,
  parseCreateUserInput,
  parseListUsersInput,
  parseSetUserStatusInput,
  parseUpdateUserProfileInput,
} from './userValidation.js'

describe('user management validation', () => {
  it('normalizes safe create-user input', () => {
    expect(
      parseCreateUserInput({
        email: ' Doctor.Local@Smart-Hospital.Local ',
        displayName: ' Synthetic   Doctor ',
        role: 'doctor',
        temporaryPassword: 'StrongPass123',
      }),
    ).toEqual({
      email: 'doctor.local@smart-hospital.local',
      displayName: 'Synthetic Doctor',
      role: 'doctor',
      temporaryPassword: 'StrongPass123',
    })
  })

  it('rejects weak temporary passwords and unknown fields', () => {
    expect(() =>
      parseCreateUserInput({
        email: 'doctor.local@smart-hospital.local',
        displayName: 'Synthetic Doctor',
        role: 'doctor',
        temporaryPassword: 'password',
      }),
    ).toThrow('Temporary password')

    expect(() =>
      parseCreateUserInput({
        email: 'doctor.local@smart-hospital.local',
        displayName: 'Synthetic Doctor',
        role: 'doctor',
        temporaryPassword: 'StrongPass123',
        passwordHash: 'not-allowed',
      }),
    ).toThrow('not allowed')
  })

  it('validates role, status, profile, and pagination payloads', () => {
    expect(
      parseListUsersInput({
        search: ' Doctor ',
        role: 'doctor',
        status: 'active',
        page: 2,
        pageSize: 20,
      }),
    ).toMatchObject({
      search: 'doctor',
      role: 'doctor',
      status: 'active',
      page: 2,
      pageSize: 20,
    })

    expect(
      parseUpdateUserProfileInput({
        uid: 'doctor-uid',
        displayName: 'Updated Doctor',
      }),
    ).toEqual({ uid: 'doctor-uid', displayName: 'Updated Doctor' })

    expect(
      parseChangeUserRoleInput({ uid: 'doctor-uid', role: 'nurse' }),
    ).toEqual({ uid: 'doctor-uid', role: 'nurse' })

    expect(
      parseSetUserStatusInput({ uid: 'doctor-uid', status: 'inactive' }),
    ).toEqual({ uid: 'doctor-uid', status: 'inactive' })
  })
})
