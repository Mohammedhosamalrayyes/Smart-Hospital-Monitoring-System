import { chromium } from '@playwright/test'
import { mkdir } from 'node:fs/promises'
import { join } from 'node:path'

const baseUrl = process.env.DEMO_REVIEW_BASE_URL ?? 'http://localhost:5173'
const chromePath =
  process.env.PLAYWRIGHT_CHROME_PATH ??
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'
const outputDir = join(process.cwd(), 'docs', 'demo-data', 'screenshots')
const accounts = {
  admin: ['admin.demo@smart-hospital.local', process.env.DEMO_ADMIN_PASSWORD],
  doctor: [
    'doctor.demo@smart-hospital.local',
    process.env.DEMO_DOCTOR_PASSWORD,
  ],
  nurse: ['nurse.demo@smart-hospital.local', process.env.DEMO_NURSE_PASSWORD],
}

if (Object.values(accounts).some(([, password]) => !password)) {
  throw new Error(
    'Set local DEMO_ADMIN_PASSWORD, DEMO_DOCTOR_PASSWORD, and DEMO_NURSE_PASSWORD.',
  )
}

await mkdir(outputDir, { recursive: true })
const browser = await chromium.launch({
  executablePath: chromePath,
  headless: true,
})

async function signIn(role, viewport = { width: 1440, height: 900 }) {
  const page = await browser.newPage({ viewport })
  const errors = []
  page.on('pageerror', (error) => errors.push(error.message))
  await page.goto(`${baseUrl}/login`, { waitUntil: 'networkidle' })
  await page.getByLabel('Email').fill(accounts[role][0])
  await page.getByLabel('Password').fill(accounts[role][1])
  await page.getByRole('button', { name: 'Sign in' }).click()
  await page.waitForURL(/\/dashboard/, { timeout: 15_000 })
  return { page, errors }
}

async function capture(page, route, filename) {
  await page.goto(`${baseUrl}${route}`, { waitUntil: 'domcontentloaded' })
  await page.waitForTimeout(15_000)
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth > window.innerWidth,
  )
  if (overflow) throw new Error(`Horizontal overflow detected in ${filename}.`)
  await page.screenshot({ path: join(outputDir, filename), fullPage: false })
}

const admin = await signIn('admin')
await capture(admin.page, '/dashboard', 'demo-admin-dashboard.png')
await capture(admin.page, '/patients', 'demo-patient-directory.png')
await capture(
  admin.page,
  '/patients/demo-patient-101',
  'demo-stable-patient.png',
)
await capture(
  admin.page,
  '/patients/demo-patient-113',
  'demo-active-alert-patient.png',
)
await capture(
  admin.page,
  '/vital-signs?patientId=demo-patient-113',
  'demo-vital-history.png',
)
await capture(admin.page, '/alerts', 'demo-alert-center.png')
await capture(admin.page, '/simulation', 'demo-simulation.png')
await capture(admin.page, '/users', 'demo-user-management.png')
await admin.page.goto(`${baseUrl}/reports`, { waitUntil: 'domcontentloaded' })
await admin.page
  .getByRole('button', { name: 'Select Operational Monitoring Summary' })
  .click({ timeout: 120_000 })
await admin.page.getByRole('button', { name: 'Preview report' }).click()
const preview = admin.page.locator('.report-preview')
await preview.waitFor()
await preview.scrollIntoViewIfNeeded()
await admin.page.screenshot({
  path: join(outputDir, 'demo-report-preview.png'),
  fullPage: false,
})
if (admin.errors.length) throw new Error(admin.errors.join('; '))
await admin.page.close()

const doctor = await signIn('doctor')
await capture(doctor.page, '/dashboard', 'demo-doctor-dashboard.png')
if (doctor.errors.length) throw new Error(doctor.errors.join('; '))
await doctor.page.close()

const nurse = await signIn('nurse')
await capture(nurse.page, '/dashboard', 'demo-nurse-dashboard.png')
if (nurse.errors.length) throw new Error(nurse.errors.join('; '))
await nurse.page.close()
const mobileNurse = await signIn('nurse', { width: 390, height: 844 })
await capture(mobileNurse.page, '/dashboard', 'demo-mobile-dashboard.png')
if (mobileNurse.errors.length) throw new Error(mobileNurse.errors.join('; '))
await mobileNurse.page.close()
await browser.close()
console.log(`Captured synthetic demo screenshots in ${outputDir}`)
