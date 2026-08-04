# Phase 7 Report: Secure Vital-Signs Alert Workflow

## Executive Summary

Phase 7 adds trusted synthetic demonstration alerts to the local Firebase Emulator Suite. The rule engine is versioned (`DEMO_ALERT_RULES_V1`), server-side, deterministic, and explicitly non-clinical. No real patient data, device, notification, diagnosis, treatment recommendation, deployment, or production Firebase connection was used.

## Architecture and Idempotency

The Phase 6 trusted vital-recording callable invokes a reusable pure evaluator after creating a valid synthetic reading. Each matching rule creates `alerts/{readingId}_{ruleCode}`. Existing IDs and duplicate create conflicts are ignored, preventing duplicates on retries. Voided or non-synthetic readings evaluate to no alerts.

## Verification Results

| Check                       | Result | Details                                                                        |
| --------------------------- | ------ | ------------------------------------------------------------------------------ |
| Lint and strict TypeScript  | Passed | Frontend and Functions                                                         |
| Unit tests                  | Passed | 17 frontend tests, 46 Functions tests                                          |
| Alert emulator integration  | Passed | Normal/no alert, deterministic multi-rule creation, lifecycle and audit checks |
| Firestore/Storage rules     | Passed | 13 rules tests, including direct alert lifecycle-write denial                  |
| `npm.cmd run verify:phase7` | Passed | Full serial regressions, alert and health smoke, build, environment validation |

## Security Review

- Alerts are created only by trusted server code from valid synthetic readings.
- Direct browser reads require active known roles and synthetic records; all browser writes are denied.
- Clients cannot choose thresholds, severity, rule version, or lifecycle actor fields.
- No full patient/vital record, secrets, diagnosis, or treatment advice is written to audit logs.

## Known Limitations

- Alert values are university-project demonstration defaults only and must never guide real care.
- The local Firebase CLI continues to warn that Firebase CLI 15 will require JDK 21+.
- Report-only `npm audit --omit=dev` has eight moderate transitive findings; its complete suggested remediation is breaking/forced and was not applied.

## Manual Actions and Phase 8 Recommendation

No cloud action is required. Phase 8 must not begin until Phase 7 passes its full gate and has its separate local commit. Any future simulation source must reuse the server-side evaluator and remain synthetic-only.
