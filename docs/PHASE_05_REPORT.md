# Phase 5 Report: Secure Patient Management

## Executive Summary

Phase 5 adds secure, synthetic-only patient management to the local Firebase Emulator Suite. No real patient record, medical identifier, Firebase project, deployment, or billing connection was created.

## Patient Architecture and Data Model

Patient data is stored in `patients/{id}` with an immutable server-generated `syntheticPatientCode`, normalized search text, synthetic display name and summary, age band, ward, bed, status, assignments, lifecycle timestamps, and `isSynthetic: true`. `systemCounters` is not used and remains covered by the deny-all Firestore fallback.

## Role and Field Permissions

| Role   | Create | Update                                    | Archive / Restore |
| ------ | ------ | ----------------------------------------- | ----------------- |
| Admin  | Yes    | All approved fields except patient number | Yes               |
| Nurse  | Yes    | Ward, bed, status, nurse assignment       | No                |
| Doctor | No     | Status, synthetic summary                 | No                |

## Completed Work

- Added callable patient list, detail, creation, role-aware update, and admin archive/restore operations.
- Generated unique `SYN-` patient numbers on the server and enforced `Synthetic` display-name and summary prefixes.
- Added `/patients` and `/patients/:patientId` with search, filters, pagination, synthetic intake, editing, and archival.
- Added deny-by-default Firestore rules: active staff can read query-proven synthetic records, and all direct client writes are denied.
- Added patient audit metadata that stores operation, actor, target ID, and field names only.

## Verification Results

| Command                            | Result                       |
| ---------------------------------- | ---------------------------- |
| Focused Functions validation tests | Passed                       |
| Frontend route and role tests      | Passed                       |
| `npm.cmd run test:rules`           | Passed: 11 tests             |
| `npm.cmd run test:patients`        | Passed: emulator integration |

The final full Phase 5 gate is recorded after its completion.

Fast checks passed on 2026-07-18: formatting, lint, TypeScript, Functions tests (34), frontend tests (15), build previously passed, and environment validation previously passed. Existing Phase 3 auth, Phase 4 user-management, rules, and full health smoke checks passed before the interrupted duplicate full gate; the current patient integration passed after the final server hardening.

## Emulator Integration Results

- Nurse created a valid synthetic patient record.
- Admin listed and archived the patient.
- Doctor updated an allowed status/summary field.
- Doctor patient creation and nurse archival were denied.
- Patient audit entries contained IDs and changed field names, not the synthetic summary.

## Security Review

- Patient validation rejects non-synthetic codes, labels, summaries, and unknown fields.
- Client writes to `patients`, `users`, and `auditLogs` remain denied.
- No password, credential, real patient data, API key, or hardcoded personal path was introduced.
- Phase 4 authentication and user-management checks remain part of the Phase 5 verification gate.

## Known Limitations

- Patient records are synthetic local training data only; no real clinical workflow or medical decision support is implemented.
- Firebase CLI 14 continues to warn that JDK 21+ will be needed by a future CLI 15 release.
- Functions emulator worker startup is slow on this Windows host.
- Report-only `npm audit --omit=dev` identifies eight moderate transitive Firebase Admin dependency findings; the complete remediation is breaking/forced and was not applied.

## Manual Actions Required

No cloud action is required. Before a future Firebase CLI 15 upgrade, install an approved JDK 21+ and repeat the emulator verification.

## Phase 6 Recommendation

Do not start Phase 6 automatically. The next approved phase may add synthetic vital-sign infrastructure only after its requirements and security model are reviewed.
