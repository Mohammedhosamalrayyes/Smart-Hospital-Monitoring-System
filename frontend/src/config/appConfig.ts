export type AppEnvironment = 'local' | 'development' | 'production'

function readEnv(value: unknown, fallback: string) {
  return typeof value === 'string' && value.length > 0 ? value : fallback
}

function readAppEnvironment(value: unknown): AppEnvironment {
  const candidate = readEnv(value, 'local')

  if (
    candidate === 'local' ||
    candidate === 'development' ||
    candidate === 'production'
  ) {
    return candidate
  }

  return 'local'
}

export const appConfig = {
  appEnv: readAppEnvironment(import.meta.env.VITE_APP_ENV),
  useFirebaseEmulators:
    readEnv(import.meta.env.VITE_USE_FIREBASE_EMULATORS, 'true') === 'true',
  firebase: {
    apiKey: readEnv(import.meta.env.VITE_FIREBASE_API_KEY, 'demo-api-key'),
    authDomain: readEnv(
      import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
      'demo-smart-hospital-gaza.firebaseapp.com',
    ),
    projectId: readEnv(
      import.meta.env.VITE_FIREBASE_PROJECT_ID,
      'demo-smart-hospital-gaza',
    ),
    storageBucket: readEnv(
      import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
      'demo-smart-hospital-gaza.appspot.com',
    ),
    appId: readEnv(import.meta.env.VITE_FIREBASE_APP_ID, 'demo-app-id'),
    messagingSenderId: readEnv(
      import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
      'demo-local-sender-id',
    ),
  },
  functionsRegion: readEnv(
    import.meta.env.VITE_FIREBASE_FUNCTIONS_REGION,
    'us-central1',
  ),
} as const

export function getRuntimeConfigurationError() {
  if (
    appConfig.appEnv === 'production' &&
    appConfig.firebase.projectId.startsWith('demo-')
  ) {
    return 'Production configuration cannot use a demo Firebase project ID.'
  }

  if (appConfig.appEnv === 'local' && !appConfig.useFirebaseEmulators) {
    return 'Local configuration must use Firebase emulators.'
  }

  return null
}

export const runtimeConfigurationError = getRuntimeConfigurationError()
