# Firebase Project Connection Guide

This guide describes future manual Firebase connection steps. Do not perform these steps until the user explicitly approves Phase 2 project connection work.

## Suggested Firebase Project Names

- Development: `smart-hospital-gaza-dev`
- Production: `smart-hospital-gaza-prod`

## Required Firebase Services

- Firebase Authentication
- Cloud Firestore
- Cloud Functions
- Firebase Hosting
- Cloud Storage for Firebase

## Manual Project Creation

1. Open Firebase Console.
2. Create the development project manually.
3. Create the production project manually only when needed.
4. Do not enable billing unless requirements are clear and explicitly approved.
5. Use synthetic data only.

Cloud Functions may require the Blaze plan depending on current Firebase requirements. Treat billing as a separate explicit approval step.

## Initial Authentication Setup

Enable only Email/password authentication when Phase 3 begins. Authentication behavior is not implemented in Phase 2.

## Web App Config

After a Firebase Web App is created, copy the Firebase Web SDK configuration into local, ignored environment files. Do not commit real values.

Recommended local files:

```text
frontend/.env.development
frontend/.env.production
```

Never place real Firebase credentials in `.env.example` files.

## Updating Aliases

Current placeholders:

```json
{
  "local": "demo-smart-hospital-gaza",
  "dev": "placeholder-smart-hospital-dev",
  "prod": "placeholder-smart-hospital-prod"
}
```

Later, replace placeholders only after explicit approval. A safe manual command would be:

```powershell
firebase.cmd use --add
```

Do not run that command automatically in this phase.

## Test With Emulators First

Before any deployment consideration:

```powershell
npm.cmd run verify:phase2
npm.cmd run predeploy:check
npm.cmd run emulators
```

## Avoid Committing Secrets

- Keep real `.env` files ignored.
- Review `git status` before commits.
- Run `npm.cmd run validate:env`.
- Never commit tokens, passwords, private keys, browser sessions, or Google account data.

## Deployment Verification

Deployment requires explicit human approval. The repository intentionally has no direct `deploy` script.

Run the predeploy check first:

```powershell
$env:SMART_HOSPITAL_ENV_FILE='frontend/.env.production'
$env:PHASE2_CHECKS_RAN='true'
npm.cmd run predeploy:check
```

## Manual Rollback Planning

If a future deployment needs rollback:

1. Use Firebase Console release history for Hosting rollback.
2. Re-deploy the previous verified Git commit only after approval.
3. Restore Firestore/Storage rules from the last verified commit.
4. Document the incident and the exact rollback commit.
