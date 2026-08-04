# Local Auth Emulator Guide

Phase 3 authentication runs only against the Firebase Local Emulator Suite.

## Start Emulators

```powershell
npm.cmd run emulators
```

## Seed Demo Auth Users

In another PowerShell window, set a local password and run the seed command against the emulators:

```powershell
$env:SMART_HOSPITAL_DEMO_PASSWORD = "choose-a-local-demo-password"
npm.cmd run seed:auth
Remove-Item Env:\SMART_HOSPITAL_DEMO_PASSWORD
```

The seed command creates synthetic local users:

| Email                                 | Role   | Status   |
| ------------------------------------- | ------ | -------- |
| `admin.local@smart-hospital.local`    | Admin  | Active   |
| `doctor.local@smart-hospital.local`   | Doctor | Active   |
| `nurse.local@smart-hospital.local`    | Nurse  | Active   |
| `inactive.local@smart-hospital.local` | Nurse  | Inactive |

Do not reuse real passwords and do not commit local password files.

## Automated Auth Integration Test

```powershell
npm.cmd run test:auth
```

The test command builds Functions, starts the Auth, Firestore, and Functions emulators, generates a temporary password in memory, seeds synthetic users, verifies custom claims, checks the callable access context, and confirms Firestore profile access rules.
