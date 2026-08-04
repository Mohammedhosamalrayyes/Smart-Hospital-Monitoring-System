# Architecture

## Frontend Architecture

The frontend is a React + Vite + TypeScript application. It uses route-based placeholder pages for future modules and a reusable application shell with navigation, page headers, accessibility-focused landmarks, and a synthetic-data warning.

Phase 3 adds a Firebase Auth context, email/password login page, inactive account page, unauthorized page, and protected route guards. Phase 4 adds the admin-only `/users` management page. Phase 5 adds `/patients` and `/patients/:patientId` for synthetic patient workflows. Navigation is filtered by the signed-in user's custom-claim role.

The UI uses local CSS variables, system fonts, responsive layouts, visible focus states, and no external font or template dependencies.

## Phase 7 Addendum

Phase 7 invokes a pure, reusable alert evaluator from the trusted vital-recording workflow. Alert documents use deterministic reading/rule IDs and immutable classification fields. Lifecycle changes use dedicated callables; direct Firestore alert writes remain denied.

## Phase 8 Addendum

Simulation sessions use a browser-owned bounded timer that requests trusted server ticks. Functions never hold a timer; they validate each request, generate deterministic synthetic values, and reuse the existing vital and alert services.

## Phase 10 Addendum

Reports use three trusted callable Functions for the catalog, structured preview, and server-generated PDF. The server revalidates filters and reloads bounded synthetic data for every preview and generation request. PDFKit runs only in the Functions workspace, returns a temporary Base64 transport payload, and does not create Firestore report documents, Storage objects, caches, or temporary files. Audit logs contain safe metadata only.

## Phase 11 Addendum

Phase 11 is a frontend-only visual-system refinement. The React application shell retains the existing route guards and role-filtered navigation while adding a collapsible desktop rail, Escape-dismissible mobile drawer, route context, tokenized CSS, reduced-motion support, and shared accessible surface patterns. No callable contract, Firebase configuration, security rule, report/PDF flow, or trusted server authorization behavior changes.

## Phase 11 Corrective Addendum

The corrective pass adds locally bundled `@fontsource/manrope` and `@fontsource/inter`, selectively imported Font Awesome SVG icons, and a client-side toast provider. These are presentation dependencies only; they do not make network requests at runtime, alter authorization, or move trusted checks from Functions. Playwright is development-only and uses the local Chrome executable for synthetic screenshot review.

## Firebase Architecture

Firebase is configured locally with a demo project ID: `demo-smart-hospital-gaza`.

- Firebase Hosting serves `frontend/dist`.
- Cloud Functions v2 hosts local backend endpoints.
- Firestore and Storage are locked down by default.
- Authentication uses the local Firebase Auth emulator and custom claims for Phase 3 RBAC.

Phase 2 adds placeholder Firebase aliases for future project separation:

- `local`: `demo-smart-hospital-gaza`
- `dev`: `placeholder-smart-hospital-dev`
- `prod`: `placeholder-smart-hospital-prod`

The placeholders are not real Firebase projects. They must be replaced only after explicit approval and local validation.

## Emulator Architecture

Local emulators provide safe development without connecting to a real Firebase project.

| Service        | Port |
| -------------- | ---: |
| Emulator UI    | 4000 |
| Hosting        | 5000 |
| Functions      | 5001 |
| Firestore      | 8080 |
| Authentication | 9099 |
| Storage        | 9199 |

## Data Flow

The frontend System Status page calls the local `healthCheck` HTTP function. The function returns a safe JSON health payload and does not expose credentials, environment variables, paths, or user data.

Authenticated callable functions use shared guards. `getMyAccessContext` returns the approved caller context fields only. Phase 4 callable Functions provide user management. Phase 5 callable Functions list, get, create, update, and archive synthetic patient records. They are the only application path that changes patient records.

## Security Boundary

Firestore requires active custom claims for user profile reads. Active users can read their own profile, active admins can read/list user profiles, and all client writes remain denied. Audit logs are server-only. Storage remains deny-all.

Deployment safety checks refuse demo project IDs, local app environments, open rules, tracked `.env` files, and missing production variables.

## Future Modules

- Authentication
- User Management
- Patient Management
- Vital Signs
- Alerts
- Dashboard
- Simulation
- Audit Logs
- Settings

## Why Firebase Was Selected

Firebase supports rapid local development, managed authentication, real-time database patterns, Cloud Functions, and a Local Emulator Suite that allows the project to progress safely without a live cloud project in Phase 1.

## Gaza Connectivity Considerations

The architecture favors local emulator development, small assets, system fonts, and clear offline-capability planning because internet connectivity may be limited or unstable.

## Offline-Capability Considerations

Production offline behavior is not enabled in Phase 1. Future phases should evaluate Firestore persistence, conflict handling, and careful sync status messaging.

## Limitations of Local Simulation

No real medical devices are connected. Future simulation modules must generate synthetic data only and must not claim clinical accuracy.

# Phase 6 Addendum

Vital-sign writes use trusted Firebase callable Functions. The browser uses callable clients for record, list, latest-summary, and void workflows and makes no direct Firestore write. `vitalSigns` contains immutable synthetic readings; `patientVitalSummaries` is a server-maintained projection for latest-reading display. Phase 6 deliberately has no alert evaluation or device/simulation source.
