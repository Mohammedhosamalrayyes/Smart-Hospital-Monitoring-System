# Authorization Matrix

Phase 3 uses Firebase Authentication custom claims for role-based access control. The only valid roles are `admin`, `doctor`, and `nurse`.

All protected access also requires `active: true`.

| Route / Resource        | Admin | Doctor | Nurse | Notes                                   |
| ----------------------- | :---: | :----: | :---: | --------------------------------------- |
| `/login`                |  Yes  |  Yes   |  Yes  | Public sign-in route                    |
| `/dashboard`            |  Yes  |  Yes   |  Yes  | Placeholder only in Phase 3             |
| `/patients`             |  Yes  |  Yes   |  Yes  | Synthetic patient workflow              |
| `/patients/:patientId`  |  Yes  |  Yes   |  Yes  | Synthetic patient details               |
| `/vital-signs`          |  Yes  |  Yes   |  Yes  | Placeholder only in Phase 3             |
| `/alerts`               |  Yes  |  Yes   |  Yes  | Placeholder only in Phase 3             |
| `/settings`             |  Yes  |  Yes   |  Yes  | Placeholder only in Phase 3             |
| `/users`                |  Yes  |   No   |  No   | Admin-only callable management workflow |
| `/system-status`        |  Yes  |   No   |  No   | Local health check view                 |
| `/reports`              |  Yes  |  Yes   |  Yes  | Secure synthetic preview and PDF export |
| `/simulation`           |  Yes  |   No   |  Yes  | Placeholder only in Phase 3             |
| `/unauthorized`         |  Yes  |  Yes   |  Yes  | Active authenticated users              |
| `/account-inactive`     |  Yes  |  Yes   |  Yes  | Inactive users are redirected here      |
| Firestore `users/{uid}` |  Yes  |  Own   |  Own  | Client writes are denied for all roles  |
| Firestore `auditLogs`   |  No   |   No   |  No   | Server-only safe audit metadata         |
| Firestore `patients`    | Read  |  Read  | Read  | Client writes are denied for all roles  |
| Firestore other data    |  No   |   No   |  No   | Future phases only                      |
| Storage                 |  No   |   No   |  No   | Deny-all in Phase 3                     |

User creation, profile updates, role changes, and activation changes are available only to active administrators through trusted callable Functions. Doctors and nurses cannot invoke those operations.

Patient creation is available to active administrators and nurses. Administrators can archive patients; doctors and nurses cannot. Patient writes remain callable-only.

# Phase 6 Addendum

| Resource                         | Active admin | Active doctor | Active nurse | Client writes |
| -------------------------------- | ------------ | ------------- | ------------ | ------------- |
| Vital-sign history and summaries | Read         | Read          | Read         | Denied        |
| Record manual vital signs        | Callable     | Denied        | Callable     | Denied        |
| Void vital-sign reading          | Callable     | Denied        | Denied       | Denied        |

# Phase 7 Addendum

| Resource         | Active admin               | Active doctor              | Active nurse      | Client writes |
| ---------------- | -------------------------- | -------------------------- | ----------------- | ------------- |
| Synthetic alerts | Read, acknowledge, resolve | Read, acknowledge, resolve | Read, acknowledge | Denied        |

# Phase 10 Addendum

| Report capability                    | Active admin      | Active doctor     | Active nurse      | Client persistence |
| ------------------------------------ | ----------------- | ----------------- | ----------------- | ------------------ |
| Catalog, preview, and PDF generation | Callable          | Callable          | Callable          | None               |
| Operational user-account metrics     | Included          | Omitted           | Omitted           | None               |
| Report audit logs                    | Server write only | Server write only | Server write only | Denied             |
| Generated PDF storage                | Not stored        | Not stored        | Not stored        | Denied             |

# Phase 11 Addendum

Phase 11 changes no route permission, callable authorization, Firestore permission, or Storage permission. The refined navigation is role-filtered for usability only; every protected route and server operation continues to enforce the matrix above. Dashboard Admin metrics remain absent for Doctor and Nurse responses and UI.
