# Environment Setup

Phase 2 defines environment structure only. It does not connect a real Firebase project.

## Environment Modes

| Mode          | Purpose                                    | Firebase project ID               |
| ------------- | ------------------------------------------ | --------------------------------- |
| `local`       | Emulator-first development                 | `demo-smart-hospital-gaza`        |
| `development` | Future shared Firebase development project | `placeholder-smart-hospital-dev`  |
| `production`  | Future production Firebase project         | `placeholder-smart-hospital-prod` |

Do not use real patient data. Do not commit real environment files. Use emulator mode for local development.

## Example Files

- `frontend/.env.example`
- `frontend/.env.local.example`
- `frontend/.env.development.example`
- `frontend/.env.production.example`
- `functions/.env.example`

Copy an example file to a local `.env` file only when needed. Real `.env` files are ignored by Git.

## Required Frontend Variables

```text
VITE_APP_ENV
VITE_USE_FIREBASE_EMULATORS
VITE_FIREBASE_PROJECT_ID
VITE_FIREBASE_API_KEY
VITE_FIREBASE_AUTH_DOMAIN
VITE_FIREBASE_STORAGE_BUCKET
VITE_FIREBASE_APP_ID
VITE_FIREBASE_MESSAGING_SENDER_ID
VITE_FIREBASE_FUNCTIONS_REGION
```

## Local Development

Use emulator mode:

```powershell
npm.cmd run emulators
npm.cmd run dev:frontend
```

Local mode must use:

```text
VITE_APP_ENV=local
VITE_USE_FIREBASE_EMULATORS=true
VITE_FIREBASE_PROJECT_ID=demo-smart-hospital-gaza
```

## Validation

Run:

```powershell
npm.cmd run validate:env
```

The validator checks example files, aliases, emulator ports, deny-all rules, and accidental tracked `.env` files.

## Production Safety

Production must not use a `demo-` project ID. Deployment requires explicit human approval and must pass:

```powershell
npm.cmd run predeploy:check
```

The predeploy check does not deploy.
