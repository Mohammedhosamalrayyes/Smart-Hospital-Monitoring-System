# Security Model

## Phase 4 Boundaries

- Development remains emulator-first.
- No real Firebase project is connected.
- No deployment is performed.
- No real patient data, medical records, or personal medical information is allowed.
- Authentication uses Firebase Auth custom claims for authorization.

## Claims

Only these claims are accepted:

| Claim    | Type    | Allowed Values             |
| -------- | ------- | -------------------------- |
| `role`   | string  | `admin`, `doctor`, `nurse` |
| `active` | boolean | `true` for system access   |

Missing, inactive, or invalid claims are denied by frontend route guards, Functions guards, and Firestore rules.

## Firestore

- `users/{uid}`:
  - Active users can read their own profile.
  - Active admins can read and list user profiles.
  - Client create, update, and delete are denied.
- `auditLogs/{auditLogId}`:
  - Client reads and writes are denied for every role.
  - Trusted server-side user-management operations write safe metadata only.
- `patients/{patientId}`:
  - Active staff can read records proven by their query to be synthetic.
  - Client create, update, and delete are denied.
  - Callable Functions require `SYN-` codes and `Synthetic` labels/summaries before writing a record.

## Storage

Firebase Storage remains deny-all. File upload workflows are not part of Phase 3.

## Secrets

No secrets are stored in tracked files. Local environment files remain ignored. The auth seed password is supplied locally and is not printed by the seed script.

## User Management

Only active administrators can invoke the callable user-management operations. The Functions validate every payload, synchronize Firebase Auth custom claims with the non-secret Firestore profile mirror, and record successful operations in `auditLogs` without passwords, temporary passwords, password hashes, tokens, or credential material.

Administrators cannot deactivate or demote themselves. The final active administrator cannot be deactivated or demoted. Firebase Auth remains the sole password store; no password material is returned by a callable or stored in Firestore.

## Patient Management

Phase 5 accepts only synthetic patient records. Active administrators and nurses can create a record; administrators can manage all fields and archive records; nurses can manage intake, location, assignment, and status fields; doctors can update only status and the synthetic summary. Safe patient audit records contain field names and IDs, never patient summaries or real identifiers.

# Phase 6 Addendum

Vital measurements are accepted only by active Admin or Nurse custom claims through a trusted callable. The server verifies a non-archived synthetic patient, rejects unknown/client-controlled metadata, controls timestamp and actor fields, and creates safe audit metadata. Direct Firestore writes to `vitalSigns` and `patientVitalSummaries` are denied. Void is an Administrator-only lifecycle operation; it never deletes or alters measurements.

## Phase 7 Addendum

Only server code evaluates the centralized demonstration thresholds. Alert IDs prevent duplicate creation for the same reading/rule. Active Admin, Doctor, and Nurse claims may view and acknowledge; only Admin and Doctor claims resolve. Client alert creation, classification, lifecycle writes, and threshold changes are denied.

## Phase 10 Addendum

Report access is callable-only and requires authenticated, active Admin, Doctor, or Nurse claims. The server derives the role, validates an exact report/filter schema, verifies synthetic patients, performs bounded reads, maps safe fields, and independently rebuilds PDF data. Admin operational reports query user counts; Doctor and Nurse paths neither query nor return those metrics.

PDF bytes exist only in server memory and the callable response. They are never stored in Firestore, audit logs, local files, or Firebase Storage. Filenames are server-generated and path-safe. Audit entries record report metadata only. Firestore access rules are unchanged and Storage remains deny-all.

## Phase 11 Addendum

Phase 11 changes presentation code only. Existing server-side authorization remains authoritative; the frontend does not derive or grant permissions. No browser storage is added for PDF/Base64 payloads, no unsafe HTML rendering or remote URL handling is introduced, and no remote fonts, analytics, tracking, or reference-image assets are loaded. Synthetic/non-clinical notices and the secure report boundary remain visible.
