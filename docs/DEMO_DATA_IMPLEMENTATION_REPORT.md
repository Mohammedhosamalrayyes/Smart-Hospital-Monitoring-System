# Demo Data Implementation Report

## Scope

This standalone post-Phase-11 deliverable adds `SMART_HOSPITAL_DEMO_DATA_V1`: an
emulator-only, deterministic presentation dataset and supporting verification,
documentation, and browser evidence. It does not start Phase 12 or modify prior
phase behavior, Firestore rules, Storage rules, indexes, or production settings.

## Dataset Design

- 14 Auth users and matching Firestore profiles: two active Administrators, four
  active Doctors, six active Nurses, an inactive Doctor, and an inactive Nurse.
- 24 fictional patients using stable `SYN-000101`–`SYN-000124` identifiers and
  unique active ward/bed assignments. Sixteen are actively monitored, six are
  historical discharged records, and two are archived records; three active records
  are assigned to Emergency Observation.
- Stable, observation, active-alert, recovery, and historical cohorts create an
  intentional story across dashboards, patient details, trends, alerts, filters,
  simulations, and reports.
- 617 timestamped readings span 30 days, with 48 recent active-patient readings and
  12 voided synthetic duplicates. Values use a fixed deterministic pseudo-random
  generator and actual alert evaluation rather than copied thresholds.
- 54 source-linked alerts span New, Acknowledged, and Resolved lifecycle states;
  20 simulation sessions and 88 safe audit events populate operational history.

## Safety and Data Boundaries

The local tooling requires the exact demo project ID, local Auth and Firestore
emulators, no `GOOGLE_APPLICATION_CREDENTIALS`, and a local Functions emulator for
verification. Every seeded Firestore record has `seedTag` and `seedVersion`; patient
and vital records retain existing synthetic flags. Reset queries only that tag and
deletes only Auth users carrying its custom claim marker.

No name, number, value, or note represents a real person or medical record. Audit
records contain no passwords, tokens, PDF/Base64, full report payload, diagnosis, or
treatment advice. The seed does not call production APIs, authenticate Firebase CLI,
or export raw emulator data.

## Automated Verification

`test:demo-data` exercises the local safety guard, prepares the data, proves a
second seed does not increase reading counts, verifies relationships and claims,
then proves selective reset preserves an untagged synthetic sentinel. `demo:verify`
checks role claims, exact user/patient counts, time bounds, voided readings, dense
recent data, unique beds, current summaries, and alert source/lifecycle integrity.

Existing dashboard and report integration suites remain the trusted verification of
role-scoped metrics, report catalog/preview/PDF behavior, synthetic disclaimer, and
filename sanitization. No security rule was relaxed for this dataset.

## Verified Results

The following checks were completed locally on 2026-07-28. The reusable emulator
test performs a complete seed, idempotent reseed, relationship verification, tagged
reset, and untagged-record preservation check in one isolated Emulator Suite run.

| Check                      | Result | Evidence                                                                                                                                          |
| -------------------------- | ------ | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| Formatting                 | Passed | Repository Prettier check passed after formatting the new scripts and documentation.                                                              |
| Lint and strict TypeScript | Passed | Frontend and Functions lint/typecheck passed; the existing frontend fast-refresh warning remains non-blocking.                                    |
| Unit and frontend tests    | Passed | 24 frontend and 68 Functions tests passed.                                                                                                        |
| Build and environment gate | Passed | Frontend and Functions production build plus local environment validation passed.                                                                 |
| Report/PDF integration     | Passed | Existing emulator suite verified catalog, preview, generated PDF, disclaimer, and sanitized filename behavior.                                    |
| Demo-data integration      | Passed | 14 users, 24 patients, 617 readings, 54 alerts, 20 sessions, 88 audit events; idempotent reseed and selective reset passed.                       |
| Firestore/Storage rules    | Passed | Existing rules suite passed without a rule change; Storage remains deny-all.                                                                      |
| Browser review             | Passed | Administrator, Doctor, Nurse, desktop/mobile, patient, alert, simulation, user, vital, and report screenshots captured from synthetic local data. |

`npm.cmd audit --omit=dev --audit-level=high` was run in report-only mode. It
reported 12 indirect dependency findings (9 moderate, 3 high); no audit fix or
dependency upgrade was applied.

## Browser Review

The local Playwright review signs in as Administrator, Doctor, and Nurse and writes
the required synthetic-only desktop and mobile screenshots. It checks for horizontal
overflow during captures. The screenshot inventory and the structured presenter flow
are retained under `docs/demo-data/`.

## Limitations

- The data is intentionally educational and non-clinical; it must not be used for
  clinical decision-making.
- The normal presentation set omits optional stress data so report row bounds remain
  representative and fast.
- Interactive demonstration actions change local state; rerun `demo:prepare` to
  restore the baseline.
