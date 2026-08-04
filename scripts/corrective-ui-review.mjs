import { chromium } from '@playwright/test'
import { mkdir } from 'node:fs/promises'
import { join } from 'node:path'

const baseUrl = process.env.UI_REVIEW_BASE_URL ?? 'http://localhost:5173'
const outputDir = join(process.cwd(), 'docs', 'user-manual', 'screenshots')
const chromePath =
  process.env.PLAYWRIGHT_CHROME_PATH ??
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'
const password = process.env.SMART_HOSPITAL_DEMO_PASSWORD

if (!password) {
  throw new Error(
    'SMART_HOSPITAL_DEMO_PASSWORD is required for synthetic UI review.',
  )
}

await mkdir(outputDir, { recursive: true })
const browser = await chromium.launch({
  executablePath: chromePath,
  headless: true,
})

async function capture(page, route, filename) {
  await page.goto(`${baseUrl}${route}`, { waitUntil: 'networkidle' })
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth > window.innerWidth,
  )
  if (overflow) throw new Error(`Horizontal overflow detected for ${filename}`)
  await page.screenshot({ path: join(outputDir, filename), fullPage: false })
}

async function screenshotLogin(name, viewport) {
  const page = await browser.newPage({ viewport })
  await capture(page, '/login', name)
  await page.close()
}

async function signIn(email, viewport = { width: 1440, height: 900 }) {
  const page = await browser.newPage({ viewport })
  const errors = []
  page.on('pageerror', (error) => errors.push(error.message))
  await page.goto(`${baseUrl}/login`, { waitUntil: 'networkidle' })
  await page.getByLabel('Email').fill(email)
  await page.getByLabel('Password').fill(password)
  await page.getByRole('button', { name: 'Sign in' }).click()
  await page.waitForURL(/\/dashboard/, { timeout: 15_000 })
  return { page, errors }
}

async function assertNoErrors(errors) {
  if (errors.length) throw new Error(`Browser errors: ${errors.join('; ')}`)
}

await screenshotLogin('login-desktop.png', { width: 1440, height: 900 })
await screenshotLogin('login-mobile.png', { width: 390, height: 844 })

const admin = await signIn('admin.local@smart-hospital.local')
await capture(admin.page, '/dashboard', 'dashboard-admin-desktop.png')
await capture(admin.page, '/patients', 'patients-desktop.png')

let patientLink = admin.page.locator('a[href^="/patients/"]').first()
if (!(await patientLink.count())) {
  await admin.page.getByRole('button', { name: 'Add Patient' }).click()
  const patientDialog = admin.page.getByRole('dialog', {
    name: 'Add Synthetic Patient',
  })
  await patientDialog.getByLabel('Synthetic code').fill('SYN-UI-1001')
  await patientDialog
    .getByLabel('Display name')
    .fill('Synthetic UI Review Patient')
  await patientDialog.getByLabel('Ward').fill('Demonstration Ward')
  await patientDialog.getByLabel('Bed number').fill('UI-01')
  await patientDialog
    .getByLabel('Synthetic summary')
    .fill('Synthetic UI review training scenario.')
  await patientDialog.getByRole('button', { name: 'Create patient' }).click()
  await admin.page.getByRole('link', { name: 'View' }).first().waitFor()
  patientLink = admin.page.locator('a[href^="/patients/"]').first()
  await admin.page.screenshot({
    path: join(outputDir, 'patients-desktop.png'),
    fullPage: false,
  })
}
if (await patientLink.count()) {
  const patientRoute = await patientLink.getAttribute('href')
  if (patientRoute)
    await capture(admin.page, patientRoute, 'patient-details-desktop.png')
}

await capture(admin.page, '/vital-signs', 'vital-signs-desktop.png')
await capture(admin.page, '/alerts', 'alerts-desktop.png')
await capture(admin.page, '/reports', 'reports-catalog-desktop.png')

const operationalReport = admin.page.getByRole('button', {
  name: 'Select Operational Monitoring Summary',
})
if (await operationalReport.count()) {
  await operationalReport.click()
  await admin.page.getByRole('button', { name: 'Preview report' }).click()
  const previewSection = admin.page.locator('.report-preview')
  await previewSection.waitFor()
  await previewSection.scrollIntoViewIfNeeded()
  await admin.page.screenshot({
    path: join(outputDir, 'report-preview-desktop.png'),
    fullPage: false,
  })
}

await capture(admin.page, '/settings', 'settings-desktop.png')
await assertNoErrors(admin.errors)
await admin.page.close()

const doctor = await signIn('doctor.local@smart-hospital.local')
await capture(doctor.page, '/dashboard', 'dashboard-doctor-desktop.png')
await assertNoErrors(doctor.errors)
await doctor.page.close()

const nurse = await signIn('nurse.local@smart-hospital.local', {
  width: 390,
  height: 844,
})
await capture(nurse.page, '/dashboard', 'dashboard-mobile.png')
await nurse.page.getByRole('button', { name: 'Open navigation' }).click()
await nurse.page.screenshot({
  path: join(outputDir, 'navigation-mobile.png'),
  fullPage: false,
})
await nurse.page.keyboard.press('Escape')
await capture(nurse.page, '/patients', 'patients-mobile.png')
await capture(nurse.page, '/vital-signs', 'vital-signs-mobile.png')
await capture(nurse.page, '/alerts', 'alerts-mobile.png')
await capture(nurse.page, '/reports', 'reports-mobile.png')
await assertNoErrors(nurse.errors)
await nurse.page.close()

await browser.close()
console.log(`Captured synthetic corrective UI screenshots in ${outputDir}`)
