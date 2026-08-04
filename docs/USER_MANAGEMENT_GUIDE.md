# User Management Guide

## Scope

Phase 4 provides local, emulator-only management of synthetic administrator, doctor, and nurse accounts. It does not create a Firebase project, deploy Functions, or use real staff, patient, or medical data.

## Access

Only an authenticated account with `role: admin` and `active: true` can access `/users` or invoke user-management callables. Doctors and nurses are denied. The page supports name/email search, role and status filters, pagination, user creation, profile name edits, role changes, and activation changes.

## Account Lifecycle

User creation validates a normalized email, display name, allowed role, and a temporary password. The password is sent only to Firebase Authentication, is never returned to the browser after submission, and is never written to Firestore or audit logs.

Role and status changes synchronize Firebase Auth custom claims and `users/{uid}` profile metadata. Administrators cannot deactivate or demote themselves, and the final active administrator is protected from deactivation or demotion.

## Data and Audit Safety

User profiles contain non-secret local metadata, including normalized name and email fields used by server-side search. Direct client writes to `users` and all client reads/writes to `auditLogs` are denied by Firestore rules. Successful managed operations write safe audit metadata only: actor ID, target ID, operation, changed field names, timestamp, and success state.

## Local Verification

Run the following from the repository root:

```powershell
npm.cmd run test:users
npm.cmd run test:rules
npm.cmd run verify:phase4
```

`test:users` seeds only temporary synthetic emulator accounts and stops its emulator suite when complete. The Functions emulator can take several minutes on this Windows host while isolated callable workers start.
