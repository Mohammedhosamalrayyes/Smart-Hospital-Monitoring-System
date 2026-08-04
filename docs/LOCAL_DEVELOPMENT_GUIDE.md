# Local Development Guide (Windows 11 PowerShell)

## Prerequisites

- Node.js 22 and npm 10 (`node --version`, `npm --version`)
- Java JDK 17 for the pinned project-local Firebase CLI
- Git
- This repository's `firebase-tools@14.27.0`; do not use `firebase login` or a real Firebase project

## Every Time You Want to Run the Project

Open two PowerShell terminals.

```powershell
Set-Location 'G:\Smart-Hospital-Monitoring-System'
npm.cmd run emulators
```

In the second terminal:

```powershell
Set-Location 'G:\Smart-Hospital-Monitoring-System'
npm.cmd run dev:frontend
```

Open the Vite URL printed by the second command (normally `http://localhost:5173`).

## Presentation Dataset

After both local services report ready, load the deterministic, synthetic
presentation data:

```powershell
npm.cmd run demo:prepare
```

This command rejects non-demo projects, non-local emulators, and active application
credentials. It selectively replaces only `SMART_HOSPITAL_DEMO_DATA_V1` records.
Use the accounts and presenter flow in [`DEMO_DATA_GUIDE.md`](DEMO_DATA_GUIDE.md).

To capture the documented local browser review after preparing the data:

```powershell
# Set the three documented local-only variables from DEMO_DATA_GUIDE.md.
$env:DEMO_ADMIN_PASSWORD = '<documented-local-admin-password>'
$env:DEMO_DOCTOR_PASSWORD = '<documented-local-doctor-password>'
$env:DEMO_NURSE_PASSWORD = '<documented-local-nurse-password>'
npm.cmd run review:demo-data
Remove-Item Env:\DEMO_ADMIN_PASSWORD, Env:\DEMO_DOCTOR_PASSWORD, Env:\DEMO_NURSE_PASSWORD
```

These are fictional emulator-only credentials. Do not use them outside the local
demo project.

The interface bundles Inter, Manrope, and Font Awesome locally. An internet
connection is not needed for runtime typography or icons. For the optional local
browser-review capture, set a temporary synthetic-only password and run:

```powershell
$env:SMART_HOSPITAL_DEMO_PASSWORD = 'choose-a-local-demo-password'
node scripts/corrective-ui-review.mjs
Remove-Item Env:\SMART_HOSPITAL_DEMO_PASSWORD
```

## First-time or Dependency Setup

Run only when `node_modules` is missing or lockfiles/dependencies changed:

```powershell
Set-Location 'G:\Smart-Hospital-Monitoring-System'
npm.cmd run install:all
npm.cmd run validate:env
```

## Local URLs

| Service                 | URL                                               |
| ----------------------- | ------------------------------------------------- |
| Frontend Vite server    | `http://localhost:5173` (confirm terminal output) |
| Emulator UI             | `http://localhost:4000`                           |
| Hosting emulator        | `http://localhost:5000` when started              |
| Functions emulator      | `http://localhost:5001`                           |
| Firestore emulator      | `http://localhost:8080`                           |
| Authentication emulator | `http://localhost:9099`                           |
| Storage emulator        | `http://localhost:9199`                           |

## Synthetic Accounts

With emulators active, seed approved synthetic accounts locally. Choose a local password; never commit, print, or reuse a real credential.

```powershell
$env:SMART_HOSPITAL_DEMO_PASSWORD = 'choose-a-local-demo-password'
npm.cmd run seed:auth
Remove-Item Env:\SMART_HOSPITAL_DEMO_PASSWORD
```

The seed output provides the safe local account identities. Use Administrator, Doctor, and Nurse accounts only to verify role-aware screens.

## Stop the Project

Press `Ctrl+C` in both terminals. Closing both terminals also stops the processes. Confirm ports are free before the next run:

```powershell
Get-NetTCPConnection -State Listen | Where-Object { $_.LocalPort -in 4000,5000,5001,5173,8080,9099,9199 }
```

No output means the expected development ports are free.

## Troubleshooting

- **Port already in use:** identify the listener with the command above and stop only the known local development process.
- **Wrong Java version:** use JDK 17 with the repository-pinned CLI; newer global CLI compatibility warnings do not authorize upgrades.
- **`npm install` issue or missing `node_modules`:** run `npm.cmd run install:all` from the repository root.
- **Functions cold start:** wait for the emulator terminal to report readiness, then retry once.
- **Blank frontend:** confirm Vite's printed URL and run `npm.cmd run validate:env`.
- **Authentication failure:** verify that emulators are active, then seed only synthetic local accounts as above.
- **PowerShell command issue:** use `npm.cmd`, `npx.cmd`, and `firebase.cmd`, not unqualified shell shims.
- **Environment validation error:** do not add real values; restore the documented local example configuration and run `npm.cmd run validate:env`.
