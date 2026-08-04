import { execFileSync } from 'node:child_process'
import { readFileSync, existsSync } from 'node:fs'
import { resolve } from 'node:path'

const root = process.cwd()
const requiredFrontendKeys = [
  'VITE_APP_ENV',
  'VITE_USE_FIREBASE_EMULATORS',
  'VITE_FIREBASE_PROJECT_ID',
  'VITE_FIREBASE_API_KEY',
  'VITE_FIREBASE_AUTH_DOMAIN',
  'VITE_FIREBASE_STORAGE_BUCKET',
  'VITE_FIREBASE_APP_ID',
  'VITE_FIREBASE_MESSAGING_SENDER_ID',
  'VITE_FIREBASE_FUNCTIONS_REGION',
]

const exampleFiles = [
  'frontend/.env.example',
  'frontend/.env.local.example',
  'frontend/.env.development.example',
  'frontend/.env.production.example',
]

const blocking = []
const warnings = []

function readText(path) {
  return readFileSync(resolve(root, path), 'utf8')
}

function parseEnv(path) {
  const values = new Map()
  for (const line of readText(path).split(/\r?\n/)) {
    const trimmed = line.trim()
    if (!trimmed || trimmed.startsWith('#')) continue
    const index = trimmed.indexOf('=')
    if (index === -1) continue
    values.set(trimmed.slice(0, index), trimmed.slice(index + 1))
  }
  return values
}

function isRealLookingApiKey(value) {
  return /^AIza[0-9A-Za-z_-]{20,}$/.test(value)
}

function hasOpenRules(text) {
  return /allow\s+(read|write|read,\s*write|write,\s*read)\s*:\s*if\s+true\s*;/.test(
    text,
  )
}

function getTrackedFiles() {
  try {
    return execFileSync('git', ['ls-files'], {
      cwd: root,
      encoding: 'utf8',
    })
      .split(/\r?\n/)
      .filter(Boolean)
  } catch {
    warnings.push('Git tracked-file inspection was skipped.')
    return []
  }
}

for (const file of exampleFiles) {
  if (!existsSync(resolve(root, file))) {
    blocking.push(`${file} is missing.`)
    continue
  }

  const env = parseEnv(file)
  const text = readText(file)

  for (const key of requiredFrontendKeys) {
    if (!env.has(key)) {
      blocking.push(`${file} is missing ${key}.`)
    }
  }

  for (const requiredText of [
    'Do not use real patient data.',
    'Do not commit real environment files.',
    'Use emulator mode for local development.',
  ]) {
    if (!text.includes(requiredText)) {
      blocking.push(`${file} is missing required warning: ${requiredText}`)
    }
  }

  const appEnv = env.get('VITE_APP_ENV')
  const useEmulators = env.get('VITE_USE_FIREBASE_EMULATORS')
  const projectId = env.get('VITE_FIREBASE_PROJECT_ID') ?? ''
  const apiKey = env.get('VITE_FIREBASE_API_KEY') ?? ''

  if (appEnv === 'local' && projectId !== 'demo-smart-hospital-gaza') {
    blocking.push(`${file} local mode must use demo-smart-hospital-gaza.`)
  }

  if (appEnv === 'local' && useEmulators !== 'true') {
    warnings.push(`${file} local mode should enable Firebase emulators.`)
  }

  if (appEnv === 'production' && projectId.startsWith('demo-')) {
    blocking.push(`${file} production mode cannot use a demo project ID.`)
  }

  if (isRealLookingApiKey(apiKey)) {
    warnings.push(`${file} contains an API key that looks real.`)
  }
}

const firebaserc = JSON.parse(readText('.firebaserc'))
for (const alias of ['local', 'dev', 'prod']) {
  if (!firebaserc.projects?.[alias]) {
    blocking.push(`.firebaserc is missing ${alias} alias.`)
  }
}
if (firebaserc.projects?.default !== 'demo-smart-hospital-gaza') {
  blocking.push('.firebaserc default project must remain local demo project.')
}

const firebaseJson = JSON.parse(readText('firebase.json'))
const expectedPorts = {
  ui: 4000,
  hosting: 5000,
  functions: 5001,
  firestore: 8080,
  auth: 9099,
  storage: 9199,
}
for (const [name, port] of Object.entries(expectedPorts)) {
  if (firebaseJson.emulators?.[name]?.port !== port) {
    blocking.push(`firebase.json emulator ${name} must use port ${port}.`)
  }
}

if (hasOpenRules(readText('firestore.rules'))) {
  blocking.push('firestore.rules contains globally open access.')
}
if (hasOpenRules(readText('storage.rules'))) {
  blocking.push('storage.rules contains globally open access.')
}

const trackedEnvFiles = getTrackedFiles().filter(
  (file) =>
    /(^|\/)\.env(\.|$)/.test(file.replaceAll('\\', '/')) &&
    !file.endsWith('.example'),
)
if (trackedEnvFiles.length > 0) {
  blocking.push(`Tracked real env files found: ${trackedEnvFiles.join(', ')}`)
}

for (const warning of warnings) {
  console.warn(`WARNING: ${warning}`)
}

if (blocking.length > 0) {
  for (const issue of blocking) {
    console.error(`BLOCKING: ${issue}`)
  }
  process.exit(1)
}

console.log('Environment validation passed.')
