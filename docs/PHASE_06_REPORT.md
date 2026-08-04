# Phase 6 Report: Vital Signs Monitoring

## Executive Summary

Phase 6 adds secure, synthetic-only manual vital-sign monitoring to the local Firebase Emulator Suite. No alert generation, simulation, diagnosis, treatment recommendation, real patient data, Firebase login, deployment, or production connection was used.

## Completed Work

- Added typed server-side vital-sign validation, list filters, role checks, immutable reading creation, latest-summary maintenance, administrator-only voiding, and safe audit events.
- Added trusted callables: `recordVitalSignsCallable`, `getLatestVitalSignsCallable`, `listPatientVitalSignsCallable`, and `voidVitalSignReadingCallable`.
- Added `/vital-signs` with synthetic-patient selection, latest measurement cards, status/date filters, paginated history, accessible trend summary, role-aware recording, and admin void confirmation.
- Added a latest-vitals section and history link to patient detail.
- Added deny-by-default Firestore rules and local emulator integration coverage.

## Data Model and Consistency

`vitalSigns/{id}` stores immutable synthetic measurements, trusted patient number, caller-derived metadata, manual source, lifecycle state, and void metadata. `patientVitalSummaries/{patientId}` stores only the latest valid reading required for display. The server creates a reading then updates the summary. On void, it selects the latest remaining valid reading or deletes the summary when no valid reading remains. No client can write either collection.

## Role Permissions

| Role                     | Read | Record | Void |
| ------------------------ | ---- | ------ | ---- |
| Active admin             | Yes  | Yes    | Yes  |
| Active nurse             | Yes  | Yes    | No   |
| Active doctor            | Yes  | No     | No   |
| Inactive/unauthenticated | No   | No     | No   |

## Verification Results

| Check                       | Result | Details                                                            |
| --------------------------- | ------ | ------------------------------------------------------------------ |
| Lint                        | Passed | Frontend and Functions ESLint                                      |
| Typecheck                   | Passed | Strict frontend and Functions TypeScript                           |
| Unit tests                  | Passed | 16 frontend tests, 37 Functions tests                              |
| Rules tests                 | Passed | 12 Firestore/Storage tests                                         |
| Vital emulator integration  | Passed | Record, role denial, summary recalculation, audit checks           |
| `npm.cmd run verify:phase6` | Passed | Full serial gate, including Phase 3-5 regressions and health smoke |

## Emulator Results

| Scenario                   | Result             | Details                                  |
| -------------------------- | ------------------ | ---------------------------------------- |
| Active nurse records       | Passed             | Immutable synthetic reading created      |
| Active doctor reads latest | Passed             | Read-only access confirmed               |
| Doctor records             | Denied as expected | Callable server enforcement              |
| Nurse voids                | Denied as expected | Administrator-only server enforcement    |
| Admin voids latest         | Passed             | Previous valid reading becomes summary   |
| Direct writes              | Denied by rules    | Readings and summaries are callable-only |
| Audit metadata             | Passed             | No measurement values or notes stored    |

## Security Review

- Validation rejects unsupported fields, client lifecycle/audit fields, invalid numeric values, archived or non-synthetic patients, and unsafe notes.
- Firestore rules allow reads only for active known roles and synthetic records; all direct writes remain denied.
- No passwords, tokens, API keys, real patient data, diagnosis, treatment advice, or personal machine paths were added.
- Alert generation is intentionally absent from Phase 6.

## Known Limitations

- The accessible history table and text trend summary avoid a heavyweight chart dependency; they are not clinical visualization.
- The local Firebase CLI warns that a future CLI 15 upgrade will require JDK 21 or newer. This project remains pinned to the existing JDK 17-compatible local CLI.
- Report-only `npm audit --omit=dev` reports nine moderate transitive dependency findings; the complete suggested remediation is breaking/forced and was not applied.
- The official SRS was found at the repository root rather than the expected `docs/` location.

## Manual Actions Required

None for local Phase 6 development. Before adopting Firebase CLI 15, install an approved JDK 21+ and repeat emulator verification.

## Phase 7 Recommendation

Do not begin Phase 7 until this report and the separate Phase 6 commit are complete. Phase 7 may add only centralized, non-clinical demonstration alert logic and must preserve the Phase 6 callable boundary.
