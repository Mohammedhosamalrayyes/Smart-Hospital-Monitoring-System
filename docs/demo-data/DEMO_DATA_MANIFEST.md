# Demo Data Manifest

## Seed Identity

- Seed tag: `SMART_HOSPITAL_DEMO_DATA_V1`
- Seed version: 1
- Seed execution time: 2026-07-28T11:09:30.231Z
- Timeline coverage: 2026-06-28T11:09:30.231Z through 2026-07-28T11:09:30.231Z; no future timestamps
- Scope: local Firebase Emulator Suite for `demo-smart-hospital-gaza` only

## Accounts

| Role          | Active | Inactive |  Total |
| ------------- | -----: | -------: | -----: |
| Administrator |      2 |        0 |      2 |
| Doctor        |      4 |        1 |      5 |
| Nurse         |      6 |        1 |      7 |
| **Total**     | **12** |    **2** | **14** |

Presentation account emails: `admin.demo@smart-hospital.local`,
`doctor.demo@smart-hospital.local`, and `nurse.demo@smart-hospital.local`.
Passwords are intentionally excluded from this manifest.

## Patients

| Status     |  Count | Notes                                         |
| ---------- | -----: | --------------------------------------------- |
| Admitted   |      8 | Active synthetic monitoring cohort            |
| Stable     |      6 | Includes observation and active-alert cohorts |
| Critical   |      2 | Active recovery-context records               |
| Discharged |      6 | Historical trends only                        |
| Archived   |      2 | Historical records only                       |
| **Total**  | **24** | Stable IDs `SYN-000101`–`SYN-000124`          |

Ward distribution: ICU A 4, ICU B 4, Emergency Observation 6, Internal Medicine 3,
Cardiac Monitoring 3, Surgical Recovery 4. Active bed assignments are unique.

## Monitoring and Alerts

| Dataset             |                       Count | Detail                                                            |
| ------------------- | --------------------------: | ----------------------------------------------------------------- |
| Vital readings      |                         617 | 605 valid, 12 voided; 48 readings in the last 24 hours            |
| Reading source      | 409 manual / 208 simulation | Deterministic, smooth fictional trends                            |
| Latest summaries    |                          24 | Derived from each patient’s newest valid reading                  |
| Alerts              |                          54 | 12 New, 15 Acknowledged, 27 Resolved; High and Critical coverage  |
| Alert severity      |       33 High / 21 Critical | Evaluated by the existing trusted evaluator                       |
| Simulation sessions |                          20 | 19 completed, 1 running; all supported modes represented          |
| Audit events        |                          88 | Safe user, patient, vital, alert, simulation, and report activity |

## Supported Report Scenarios

- Patient Monitoring Summary: rich histories for every active patient.
- Vital Signs History: stable, observation, alert, and recovery trends.
- Alerts Report: New, Acknowledged, Resolved, High, and Critical examples.
- Operational Monitoring Summary: non-zero patients, readings, alerts, simulations,
  activity, and Admin-only user metrics.

All records are fictional, synthetic, non-clinical, and local-emulator-only. No
password, real personal data, PDF/Base64 payload, token, or report payload is stored
in this manifest or seeded audit data.
