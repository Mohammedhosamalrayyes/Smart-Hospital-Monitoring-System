import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import {
  assertFails,
  initializeTestEnvironment,
  type RulesTestEnvironment,
} from '@firebase/rules-unit-testing'
import { getDownloadURL, ref, uploadString } from 'firebase/storage'
import { afterAll, beforeAll, describe, it } from 'vitest'

let testEnv: RulesTestEnvironment

beforeAll(async () => {
  testEnv = await initializeTestEnvironment({
    projectId: 'demo-smart-hospital-gaza',
    storage: {
      rules: readFileSync(resolve('storage.rules'), 'utf8'),
      host: '127.0.0.1',
      port: 9199,
    },
  })
})

afterAll(async () => {
  await testEnv.cleanup()
})

describe('Storage security rules', () => {
  it('denies public reads', async () => {
    const storage = testEnv.unauthenticatedContext().storage()

    await assertFails(getDownloadURL(ref(storage, 'public/sample.txt')))
  })

  it('denies public writes', async () => {
    const storage = testEnv.unauthenticatedContext().storage()

    await assertFails(uploadString(ref(storage, 'public/sample.txt'), 'demo'))
  })
})
