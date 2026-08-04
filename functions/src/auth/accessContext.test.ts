import { HttpsError } from 'firebase-functions/v2/https'
import { describe, expect, it } from 'vitest'
import { assertAdmin } from './assertRole.js'
import { buildAccessContext } from './accessContext.js'
import type { CallableAuthContext } from './authTypes.js'

function auth(token: Record<string, unknown>): CallableAuthContext {
  return {
    uid: 'synthetic-user',
    token,
  }
}

describe('function auth guards', () => {
  it('rejects unauthenticated access', () => {
    expect(() => buildAccessContext(null)).toThrow(HttpsError)
  })

  it('rejects inactive claims', () => {
    expect(() =>
      buildAccessContext(auth({ role: 'admin', active: false })),
    ).toThrow(HttpsError)
  })

  it('rejects missing-role claims', () => {
    expect(() => buildAccessContext(auth({ active: true }))).toThrow(HttpsError)
  })

  it('rejects invalid-role claims', () => {
    expect(() =>
      buildAccessContext(auth({ role: 'manager', active: true })),
    ).toThrow(HttpsError)
  })

  it('allows admin through admin guard', () => {
    expect(assertAdmin(auth({ role: 'admin', active: true }))).toBe('admin')
  })

  it('rejects doctor and nurse through admin guard', () => {
    expect(() => assertAdmin(auth({ role: 'doctor', active: true }))).toThrow(
      HttpsError,
    )
    expect(() => assertAdmin(auth({ role: 'nurse', active: true }))).toThrow(
      HttpsError,
    )
  })

  it('returns only approved access context fields', () => {
    const context = buildAccessContext(
      auth({
        role: 'doctor',
        active: true,
        name: 'Synthetic Doctor',
        email: 'doctor.local@example.local',
      }),
    )

    expect(context).toEqual({
      uid: 'synthetic-user',
      role: 'doctor',
      active: true,
      displayName: 'Synthetic Doctor',
    })
    expect(context).not.toHaveProperty('email')
    expect(context).not.toHaveProperty('token')
  })
})
