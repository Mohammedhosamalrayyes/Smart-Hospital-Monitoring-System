import { initializeApp } from 'firebase/app'
import { getAuth, connectAuthEmulator } from 'firebase/auth'
import { getFirestore, connectFirestoreEmulator } from 'firebase/firestore'
import { getFunctions, connectFunctionsEmulator } from 'firebase/functions'
import { getStorage, connectStorageEmulator } from 'firebase/storage'
import { appConfig } from './appConfig'

export const firebaseProjectId = appConfig.firebase.projectId
export const functionsRegion = appConfig.functionsRegion
export const useFirebaseEmulators = appConfig.useFirebaseEmulators

const app = initializeApp(appConfig.firebase)

export const auth = getAuth(app)
export const db = getFirestore(app)
export const functions = getFunctions(app, functionsRegion)
export const storage = getStorage(app)

declare global {
  var __smartHospitalEmulatorsConnected: boolean | undefined
}

export function connectLocalEmulators() {
  if (!useFirebaseEmulators || globalThis.__smartHospitalEmulatorsConnected) {
    return
  }

  connectAuthEmulator(auth, 'http://127.0.0.1:9099', {
    disableWarnings: true,
  })
  connectFirestoreEmulator(db, '127.0.0.1', 8080)
  connectFunctionsEmulator(functions, '127.0.0.1', 5001)
  connectStorageEmulator(storage, '127.0.0.1', 9199)

  globalThis.__smartHospitalEmulatorsConnected = true
}

connectLocalEmulators()
