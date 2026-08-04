# Firestore Data Model Draft

This draft is for future planning only. These collections are not implemented in Phase 1. All future sample records must be synthetic.

## users

- Purpose: Store application profile and role metadata for authenticated staff.
- Implemented Phase 3 fields: uid, displayName, email, role, status, createdBy, lastLoginAt, schemaVersion, updatedAt.
- Future fields: department, createdAt, updatedBy, deactivatedAt.
- Relationships: Firebase Auth UID as document ID.
- Expected indexes: role + isActive, department + role.
- Access roles in Phase 3: Admin reads/lists profiles; Doctor and Nurse read only their own profile. Client writes are denied.
- Retention: Keep audit-relevant user metadata according to project policy.
- Synthetic-data restriction: Demo users only.

## patients

- Purpose: Store synthetic patient records for monitoring workflows.
- Implemented Phase 5 fields: syntheticPatientCode, displayName, normalizedSearch, ageBand, ward, bedNumber, status, assignedDoctorUid, assignedNurseUid, diagnosisSummary, isSynthetic, createdAt, updatedAt, createdBy, updatedBy, archivedAt, schemaVersion.
- Relationships: Assigned staff IDs reference `users`.
- Expected indexes: ward + status, assignedDoctorId + status.
- Access roles: Active staff read synthetic records; server callables perform all writes. Admin manages/archives, Nurse creates and updates intake fields, Doctor updates status and synthetic summary.
- Retention: Synthetic records only; Phase 5 uses soft archive rather than delete.
- Synthetic-data restriction: Never store real patient identifiers.

## vitalSigns

- Purpose: Store immutable manually recorded synthetic vital-sign readings.
- Implemented Phase 6 fields: id, patientId, patientNumber, heartRateBpm, temperatureC, oxygenSaturationPct, systolicBloodPressureMmHg, diastolicBloodPressureMmHg, recordedAt, recordedBy, recordedByRole, source, note, isSynthetic, schemaVersion, readingStatus, voidedAt, voidedBy, voidReason.
- Relationships: patientId references `patients`; `patientVitalSummaries/{patientId}` provides the latest valid display summary.
- Access roles: Active Admin/Doctor/Nurse read synthetic data; Admin/Nurse record through trusted callables; only Admin voids through a trusted callable.
- Retention: Readings are never hard deleted; voided readings remain in history.
- Synthetic-data restriction: Manual local demonstration readings only.

## alerts

- Purpose: Store immutable synthetic demonstration alert classifications derived by server code from vital signs.
- Implemented Phase 7 fields: id, patientId, patientNumber, vitalSignReadingId, ruleCode, ruleVersion, severity, title, safeMessage, triggeringMeasurement, thresholdOperator, thresholdValue, observedValue, unit, status, lifecycle timestamps/actors, resolutionNote, isSynthetic, schemaVersion.
- Relationships: patientId references `patients`; vitalSignReadingId references `vitalSigns`.
- Access roles: Active staff reads; Admin/Doctor resolve; Nurse acknowledges only; all writes use trusted callables.
- Retention: Alerts are not hard deleted.
- Synthetic-data restriction: Demonstration thresholds only; no clinical decision support claims.

## medicalNotes

- Purpose: Store synthetic notes for academic workflow demos.
- Proposed fields: patientId, authorId, noteType, content, createdAt, updatedAt.
- Relationships: patientId references `patients`; authorId references `users`.
- Expected indexes: patientId + createdAt, authorId + createdAt.
- Access roles: Assigned Doctor/Nurse create and read according to future policy.
- Retention: Strict synthetic-only policy.
- Synthetic-data restriction: Never enter real clinical notes.

## simulationSessions

- Purpose: Track synthetic data generation sessions.
- Proposed fields: startedBy, status, scenarioName, startedAt, stoppedAt, configurationSummary.
- Relationships: startedBy references `users`.
- Expected indexes: status + startedAt, startedBy + startedAt.
- Access roles: Admin controls; staff may read status if needed.
- Retention: Keep for reproducibility and audit.
- Synthetic-data restriction: Generated test data only.

## auditLogs

- Purpose: Record security and workflow events.
- Implemented report fields: action, actorUid, actorRole, targetType, reportType, selectedRange, optional patientId and patientNumber, filterNames, resultCount, truncated, optional generatedByteLength, success, createdAt, schemaVersion.
- Relationships: actorId references `users` when authenticated.
- Expected indexes: actorId + createdAt, resourceType + createdAt.
- Access roles: Admin read only; system writes.
- Retention: Defined by project audit policy.
- Synthetic-data restriction: Do not log secrets or real patient data.

## reports and generated PDFs

Phase 10 deliberately creates no report or PDF collection. Structured previews are ephemeral callable responses. Generated PDF bytes are kept only in memory for the response and are never written to Firestore or Storage.

## systemSettings

- Purpose: Store application configuration for future phases.
- Proposed fields: key, value, updatedBy, updatedAt.
- Relationships: updatedBy references `users`.
- Expected indexes: key.
- Access roles: Admin manages; application reads limited safe settings.
- Retention: Keep current and optionally historical versions.
- Synthetic-data restriction: Do not store secrets or production credentials.
