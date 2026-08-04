# Presentation Demo Data Guide

## Purpose

`SMART_HOSPITAL_DEMO_DATA_V1` is a deterministic, fictional, non-clinical dataset
for demonstrating every Smart Hospital Monitoring System workflow locally. It
populates the local Firebase Emulator Suite only; it never connects to a real
Firebase project.

## Safety Rules

- Use synthetic records only. The seeded names, patient numbers, events, and values
  are fictional demonstration content, not medical records.
- The seeder refuses a non-demo project, non-local Auth or Firestore emulator, active
  application credentials, and (for verification) a non-local Functions emulator.
- Do not run `firebase login`, `firebase deploy`, `firebase use --add`, or `gcloud`.
- Reset removes only records marked with `SMART_HOSPITAL_DEMO_DATA_V1`; untagged
  local data and all rules, indexes, and project configuration are preserved.

## Prerequisites

- Node.js 22, npm 10, Java JDK 17, and Windows PowerShell.
- The repository-local Firebase CLI and the demo project ID
  `demo-smart-hospital-gaza`.
- Ports 4000, 5000, 5001, 5173, 8080, 9099, and 9199 available before startup.

## Start the Local Demo

In the first PowerShell terminal:

```powershell
Set-Location 'G:\Smart-Hospital-Monitoring-System'
npm.cmd run emulators
```

In a second terminal:

```powershell
Set-Location 'G:\Smart-Hospital-Monitoring-System'
npm.cmd run dev:frontend
```

Then prepare the complete dataset in either terminal:

```powershell
npm.cmd run demo:prepare
```

Open `http://localhost:5173`; the Emulator UI is `http://localhost:4000`.

## Local Demo Accounts

**LOCAL FIREBASE EMULATOR ONLY. Never use production credentials.**

| Role          | Email                              | Password          |
| ------------- | ---------------------------------- | ----------------- |
| Administrator | `admin.demo@smart-hospital.local`  | `DemoAdmin!2026`  |
| Doctor        | `doctor.demo@smart-hospital.local` | `DemoDoctor!2026` |
| Nurse         | `nurse.demo@smart-hospital.local`  | `DemoNurse!2026`  |

The seed also creates a backup Administrator, four active Doctors, six active
Nurses, one inactive Doctor, and one inactive Nurse. Inactive accounts deliberately
cannot access the application.

## Seed, Verify, and Reset

```powershell
# Upsert the tagged dataset and refresh its manifest.
npm.cmd run demo:seed

# Check counts, claims, timestamps, relationships, summaries, and alert lifecycle.
npm.cmd run demo:verify

# Remove only SMART_HOSPITAL_DEMO_DATA_V1 records.
npm.cmd run demo:reset

# Reset, seed, verify, and refresh the manifest in one safe command.
npm.cmd run demo:prepare
```

`demo:seed` uses stable IDs, so running it repeatedly does not create duplicate
users, patients, readings, alerts, sessions, or audit events. `demo:reset` reports
inspected collections plus tagged records removed and untagged records preserved.

## Browser Review and Screenshots

With the data prepared and Vite running, use the locally installed Chrome browser:

```powershell
$env:DEMO_ADMIN_PASSWORD = 'DemoAdmin!2026'
$env:DEMO_DOCTOR_PASSWORD = 'DemoDoctor!2026'
$env:DEMO_NURSE_PASSWORD = 'DemoNurse!2026'
npm.cmd run review:demo-data
Remove-Item Env:\DEMO_ADMIN_PASSWORD, Env:\DEMO_DOCTOR_PASSWORD, Env:\DEMO_NURSE_PASSWORD
```

The command writes synthetic-only evidence to `docs/demo-data/screenshots/` and
checks each captured viewport for horizontal overflow.

## Recreate Before a Presentation

1. Stop any stale local emulator or Vite process occupying a documented port.
2. Start the Emulator Suite, then Vite, using the commands above.
3. Run `npm.cmd run demo:prepare` and wait for its verification result.
4. Sign in with the Administrator account and follow
   [`demo-data/DEMO_PRESENTATION_WALKTHROUGH.md`](demo-data/DEMO_PRESENTATION_WALKTHROUGH.md).
5. If an interactive alert or simulation changes the story, run `demo:prepare` again
   before the next rehearsal to restore the baseline.

## Troubleshooting

- **Emulator guard fails:** check that the project is exactly
  `demo-smart-hospital-gaza`, hosts are `localhost` or `127.0.0.1`, and Auth,
  Firestore, and Functions are running on the documented ports.
- **Port is already in use:** identify the listener with `Get-NetTCPConnection` and
  stop only the known local development process.
- **Login fails:** rerun `npm.cmd run demo:prepare`; do not create real accounts.
- **Screenshot review cannot find Chrome:** set `PLAYWRIGHT_CHROME_PATH` to a local
  Chrome executable, then rerun the review command.
- **Stale or changed demo data:** run `npm.cmd run demo:prepare`, not a destructive
  Firebase import or export command.

## Safe Shutdown

Press `Ctrl+C` in each local terminal. Confirm no listener remains before leaving
the machine:

```powershell
Get-NetTCPConnection -State Listen | Where-Object { $_.LocalPort -in 4000,5000,5001,5173,8080,9099,9199 }
```

No output means the documented local ports are free.
