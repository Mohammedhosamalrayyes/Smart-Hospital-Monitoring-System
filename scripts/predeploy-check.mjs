import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'

const root = process.cwd()
const blocking = []
const checklist = []

function readText(path) {
  return readFileSync(resolve(root, path), 'utf8')
}

function parseEnvFile(path) {
  if (!existsSync(resolve(root, path))) return new Map()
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

function hasOpenRules(text) {
  return /allow\s+(read|write|read,\s*write|write,\s*read)\s*:\s*if\s+true\s*;/.test(
    text,
  )
}

function gitLsFiles() {
  return execFileSync('git', ['ls-files'], { cwd: root, encoding: 'utf8' })
    .split(/\r?\n/)
    .filter(Boolean)
}

const envFile =
  process.env.SMART_HOSPITAL_ENV_FILE || 'frontend/.env.production'
const env = parseEnvFile(envFile)
const appEnv = process.env.VITE_APP_ENV || env.get('VITE_APP_ENV') || 'local'
const projectId =
  process.env.VITE_FIREBASE_PROJECT_ID ||
  env.get('VITE_FIREBASE_PROJECT_ID') ||
  'demo-smart-hospital-gaza'

checklist.push(`Environment file checked: ${envFile}`)
checklist.push(`App environment: ${appEnv}`)
checklist.push(`Project ID: ${projectId}`)

if (projectId.startsWith('demo-')) {
  blocking.push('Deployment refused: project ID starts with demo-.')
}

if (appEnv === 'local') {
  blocking.push('Deployment refused: app environment is local.')
}

for (const key of [
  'VITE_APP_ENV',
  'VITE_FIREBASE_PROJECT_ID',
  'VITE_FIREBASE_API_KEY',
  'VITE_FIREBASE_AUTH_DOMAIN',
  'VITE_FIREBASE_STORAGE_BUCKET',
  'VITE_FIREBASE_APP_ID',
  'VITE_FIREBASE_FUNCTIONS_REGION',
]) {
  if (!env.has(key) && !process.env[key]) {
    blocking.push(`Deployment refused: missing ${key}.`)
  }
}

if (hasOpenRules(readText('firestore.rules'))) {
  blocking.push('Deployment refused: Firestore rules are globally open.')
}
if (hasOpenRules(readText('storage.rules'))) {
  blocking.push('Deployment refused: Storage rules are globally open.')
}

const trackedEnvFiles = gitLsFiles().filter(
  (file) =>
    /(^|\/)\.env(\.|$)/.test(file.replaceAll('\\', '/')) &&
    !file.endsWith('.example'),
)
if (trackedEnvFiles.length > 0) {
  blocking.push(
    `Deployment refused: real env files are tracked: ${trackedEnvFiles.join(', ')}`,
  )
}

const checksWereRun = process.env.PHASE2_CHECKS_RAN === 'true'
if (!checksWereRun) {
  blocking.push(
    'Deployment refused: set PHASE2_CHECKS_RAN=true only after required checks pass in the same process.',
  )
}

console.log('Predeploy safety checklist:')
for (const item of checklist) {
  console.log(`- ${item}`)
}
console.log('- Deployment requires explicit human approval.')
console.log('- This script never deploys.')

if (blocking.length > 0) {
  for (const issue of blocking) {
    console.error(`BLOCKING: ${issue}`)
  }
  process.exit(1)
}

console.log('Predeploy safety check passed. Manual approval is still required.')
