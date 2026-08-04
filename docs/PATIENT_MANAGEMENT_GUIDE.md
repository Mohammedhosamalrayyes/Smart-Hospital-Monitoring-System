# Patient Management Guide

## Scope

Phase 5 manages synthetic local training records only. It does not handle real patients, medical identifiers, vital signs, alerts, or clinical decision support.

## Workflow

Active administrators and nurses can create a patient. The server generates a unique immutable `SYN-` patient number from the new Firestore document ID. Search matches the number and normalized synthetic display name; server-side list results support status, ward, and pagination filters.

Administrators can edit approved administrative fields, archive, and restore records. Nurses can update ward, bed, status, and nurse assignment. Doctors can update status and the synthetic summary. Server logic rejects changed fields outside the caller's role and unknown fields.

## Security

All browser Firestore patient writes are denied. Callable Functions validate synthetic labels and summaries, write records, and create safe audit metadata containing IDs, operation names, and field names only. Audit logs never include a full patient object or summary text.
