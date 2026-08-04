# Report Catalog

All report access requires a valid Firebase Authentication session, a trusted `admin`, `doctor`, or `nurse` custom claim, and `active: true`.

| Report                         | Required filters         | Optional filters                              |               Maximum returned rows | Roles                |
| ------------------------------ | ------------------------ | --------------------------------------------- | ----------------------------------: | -------------------- |
| Patient Monitoring Summary     | Synthetic patient, range | None                                          | 50 readings, 50 alerts, 20 sessions | Admin, Doctor, Nurse |
| Vital Signs History            | Synthetic patient, range | Source, reading status                        |                                 300 | Admin, Doctor, Nurse |
| Alerts Report                  | Range                    | Synthetic patient, severity, lifecycle status |                                 300 | Admin, Doctor, Nurse |
| Operational Monitoring Summary | Dashboard range          | None                                          |          Bounded 300-document scans | Admin, Doctor, Nurse |

## Patient Monitoring Summary

Includes the synthetic patient number and display name, record and admission status, ward and bed, latest valid reading, bounded range counts, alert severity and lifecycle totals, recent readings, recent alerts, and recent simulation sessions.

## Vital Signs History

Includes recorded time, heart rate, temperature, oxygen saturation, systolic and diastolic pressure, source, reading status, recorder role, and safe void information. It never returns actor credentials or unrestricted patient documents.

## Alerts Report

Includes the demonstration rule code and version, observed value, demonstration threshold, unit, severity, lifecycle status, lifecycle timestamps, and safe resolution note.

## Operational Monitoring Summary

Uses the Phase 9 metric definitions for patient, vital-sign, alert, and simulation metrics and their distributions. Admin responses and PDFs additionally include total, active, and inactive users plus Admin, Doctor, and Nurse counts. Doctor and Nurse responses do not contain those user-account metrics.

## Supported ranges

- `last_24_hours`
- `last_7_days`
- `last_30_days`

Custom ranges are intentionally not implemented in Phase 10. This keeps the validation and query boundary explicit and prevents ranges longer than 30 days.
