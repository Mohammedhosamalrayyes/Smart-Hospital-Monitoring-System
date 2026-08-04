# Smart Hospital Monitoring System

Smart Hospital Monitoring System is a web-based university graduation project designed for Gaza healthcare education and demonstration contexts. Phase 11 adds the Smart Clinical Command Center design system while keeping Firebase emulator development as the only active environment.

> Development Environment - Synthetic Data Only

No real patient information, real medical records, production Firebase project, billing account, or live medical device is connected in this phase.

## Technology Stack

- Frontend: React, Vite, TypeScript, React Router
- Styling: CSS variables and reusable components
- Backend logic: Firebase Cloud Functions v2 with TypeScript
- Authentication target: Firebase Authentication
- Database target: Cloud Firestore
- Hosting target: Firebase Hosting
- Local development: Firebase Local Emulator Suite
- Testing: Vitest, React Testing Library, Firebase Rules Unit Testing
- Runtime: Node.js 22
- Package manager: npm

## Folder Structure

```text
frontend/                  React + Vite application
functions/                 Firebase Functions v2 TypeScript package
docs/                      Project documentation and phase reports
assets/                    Preserved project assets
tests/rules/               Firestore and Storage rules tests
scripts/                   Future local automation scripts
.firebase-emulator-data/   Ignored local emulator exports
```

## Required Tools

- Node.js 22
- npm 10
- Global Firebase CLI 15 for general CLI checks; project-local `firebase-tools@14.27.0` for JDK 17 emulator compatibility
- Java JDK 17
- Git
- Windows PowerShell

Use `npm.cmd` and `npx.cmd` in PowerShell if script wrappers are blocked.

## Installation

```powershell
npm.cmd run install:all
```

## Local Development

```powershell
npm.cmd run emulators
npm.cmd run dev:frontend
```

The demo project ID is `demo-smart-hospital-gaza`. It is local-only and is not connected to a real Firebase project.

## Presentation Demo Data

With the local Emulator Suite and frontend running, prepare the complete fictional
presentation dataset:

```powershell
npm.cmd run demo:prepare
```

It only operates against `demo-smart-hospital-gaza` on localhost and selectively
replaces records tagged `SMART_HOSPITAL_DEMO_DATA_V1`. Read
[`docs/DEMO_DATA_GUIDE.md`](docs/DEMO_DATA_GUIDE.md) for the local-only accounts,
reset steps, screenshot review, and presenter workflow.

To seed local Auth emulator accounts, run this while emulators are active:

```powershell
$env:SMART_HOSPITAL_DEMO_PASSWORD = "choose-a-local-demo-password"
npm.cmd run seed:auth
Remove-Item Env:\SMART_HOSPITAL_DEMO_PASSWORD
```

This repository includes project-local `firebase-tools@14.27.0` for emulator compatibility with JDK 17. Use the npm scripts instead of invoking the global Firebase CLI directly during Phase 1.

## Emulator Ports

| Emulator       | Port |
| -------------- | ---: |
| Emulator UI    | 4000 |
| Hosting        | 5000 |
| Functions      | 5001 |
| Firestore      | 8080 |
| Authentication | 9099 |
| Storage        | 9199 |

## Environment Variables

Copy `frontend/.env.example` to `frontend/.env.local` only for local development. Do not commit local environment files.

## Testing and Verification

```powershell
npm.cmd run format:check
npm.cmd run lint
npm.cmd run typecheck
npm.cmd run test
npm.cmd run test:auth
npm.cmd run test:users
npm.cmd run test:patients
npm.cmd run test:vitals
npm.cmd run test:alerts
npm.cmd run test:simulation
npm.cmd run test:dashboard
npm.cmd run test:reports
npm.cmd run test:ui
npm.cmd run test:demo-data
npm.cmd run test:rules
npm.cmd run build
npm.cmd run verify:phase7
npm.cmd run verify:phase8
npm.cmd run verify:phase9
npm.cmd run verify:phase10
npm.cmd run verify:phase11
npm.cmd run verify:demo-data
```

## Troubleshooting

- If PowerShell blocks `firebase`, use `firebase.cmd`.
- If PowerShell blocks `npm` or `npx`, use `npm.cmd` and `npx.cmd`.
- If emulator ports are occupied, close the conflicting development process before starting emulators.
- If the global Firebase CLI reports that Java 21 is required, use `npm.cmd run emulators` from this repository; the project-local CLI is pinned for JDK 17 compatibility.
- Do not run `firebase login`, `firebase deploy`, or project connection commands without explicit approval.

## Current Status

The Phase 11 corrective pass adds locally bundled Manrope/Inter typography, tree-shaken Font Awesome icons, accessible feedback foundations, browser-captured synthetic screenshots, and an illustrated English Word user manual. All prior emulator-only authentication, RBAC, synthetic workflows, bounded reports, PDF security, and non-clinical safeguards remain unchanged.

## Environment Validation

```powershell
npm.cmd run validate:env
npm.cmd run verify:phase2
npm.cmd run predeploy:check
```

`predeploy:check` is a safety gate only. It does not deploy, and it is expected to refuse deployment while placeholder/demo project IDs are configured.
