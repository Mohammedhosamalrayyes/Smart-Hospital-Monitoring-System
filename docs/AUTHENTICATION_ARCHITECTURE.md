# Authentication Architecture

Phase 3 adds the authentication boundary without implementing real user management.

## Source of Truth

- Firebase Authentication stores staff sign-in accounts.
- Custom claims store authorization state:
  - `role`: `admin`, `doctor`, or `nurse`
  - `active`: `true` or `false`
- Firestore `users/{uid}` stores non-secret staff profile metadata for the local emulator.

## Frontend Flow

1. `AuthProvider` subscribes to Firebase Auth token changes.
2. The current token is read with `getIdTokenResult(true)`.
3. Claims are parsed locally and invalid claims move the session to an error state.
4. Inactive users are redirected to `/account-inactive`.
5. `RequireAuth` protects authenticated routes.
6. `RequireRole` enforces role-specific route access.

The login page supports email and password only. Registration, social login, and role selection are intentionally not present.

## Functions Flow

Callable functions use shared guard helpers:

- `assertAuthenticated`
- `assertActiveUser`
- `assertRole`
- `buildAccessContext`

`getMyAccessContext` returns only approved fields: `uid`, `role`, `active`, and `displayName`.

## Security Rules

Firestore rules trust only Firebase Auth custom claims, not client-submitted data. Active users can read their own profile, active admins can read/list user profiles, and all client profile writes are denied.

Storage remains deny-all during Phase 3.

## Emulator-Only Seed

`scripts/seed-auth-emulator.mjs` refuses to run unless the Auth and Firestore emulators are configured and the project ID starts with `demo-`. The demo password must come from `SMART_HOSPITAL_DEMO_PASSWORD` or a local-only command-line option. The script does not print the password.
