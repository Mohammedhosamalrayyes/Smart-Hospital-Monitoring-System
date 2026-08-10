# Smart Hospital Monitoring System

## Graduation Project Defense and Supervisor Interview Q&A Guide

**Academic purpose:** a local, synthetic, simulation-based university project that demonstrates secure hospital-monitoring workflows.  
**Intended reader:** a team member preparing to explain the submitted system honestly and confidently.  
**Important disclaimer:** this is not a medical device, is not clinically validated, has no real sensors or patient records, and is not deployed to production. It must not be used for clinical decisions.  
**Repository state reviewed:** `master`, latest documented commits include `30d6d1b` (demo documentation) and `91fb5e3` (synthetic presentation dataset). The current working tree also contains an existing modification to the demo-data manifest; this guide does not alter it.

## Table of Contents

- [1. Quick Study Guide](#1-quick-study-guide)
- [2. Project Overview Questions](#2-project-overview-questions)
- [3. Problem, Objectives, Scope, and Requirements](#3-problem-objectives-scope-and-requirements)
- [4. System Users and RBAC](#4-system-users-and-rbac)
- [5. System Architecture](#5-system-architecture)
- [6. Technology Stack](#6-technology-stack)
- [7. Firebase and Local Emulators](#7-firebase-and-local-emulators)
- [8. Authentication and User Management](#8-authentication-and-user-management)
- [9. Patient Management](#9-patient-management)
- [10. Vital Signs](#10-vital-signs)
- [11. Alert Engine](#11-alert-engine)
- [12. Synthetic Simulation](#12-synthetic-simulation)
- [13. Dashboard](#13-dashboard)
- [14. Reports and PDF Export](#14-reports-and-pdf-export)
- [15. Data Model](#15-data-model)
- [16. Security](#16-security)
- [17. Testing and Quality Assurance](#17-testing-and-quality-assurance)
- [18. UI/UX, Responsiveness, and Accessibility](#18-uiux-responsiveness-and-accessibility)
- [19. Demo Data](#19-demo-data)
- [20. Development Process and Teamwork](#20-development-process-and-teamwork)
- [21. Local Running and Troubleshooting](#21-local-running-and-troubleshooting)
- [22. Limitations and Future Work](#22-limitations-and-future-work)
- [23. Critical and Trick Questions](#23-critical-and-trick-questions)
- [24. Code-Level Questions](#24-code-level-questions)
- [25. Demonstration Scenarios](#25-demonstration-scenarios)
- [26. Rapid-Fire Questions](#26-rapid-fire-questions)
- [27. Glossary](#27-glossary)
- [28. Questions to Confirm with the Team](#28-questions-to-confirm-with-the-team)
- [29. Final Night Revision Sheet](#29-final-night-revision-sheet)
- [30. Mock Interview](#30-mock-interview)
- [Repository Sources Reviewed](#repository-sources-reviewed)

## 1. Quick Study Guide

### One sentence

We built a secure, role-aware, local demonstration system that lets hospital staff manage synthetic patients, monitor synthetic vital signs, handle alerts, run simulations, and produce bounded reports without using real medical data.

### 30-second explanation

Our Smart Hospital Monitoring System is an academic prototype. It uses a React and TypeScript frontend, Firebase Authentication, Cloud Functions, Firestore, and the Firebase Emulator Suite. Administrators, Doctors, and Nurses have different permissions. The system records synthetic readings, creates demonstration alerts from server-side rules, supports controlled simulations, and creates secure PDF reports. Everything runs locally with fictional data, so it demonstrates the workflow without claiming to be a real hospital system.

### 1-minute explanation

We started from the problem that a monitoring workflow needs clear roles, reliable history, alert follow-up, and safe reporting. We created a layered local architecture: React provides the interface; Firebase Auth identifies the user; trusted callable Functions validate requests and apply permissions; Firestore holds only synthetic records; and the Emulator Suite keeps the work local. Important decisions are server-side: patient changes, vital recording, alert lifecycle, simulation ticks, dashboard aggregation, and PDF generation. We also added deterministic demo data, tests, security rules, responsive UI, and documentation. The result is a realistic academic demonstration, not clinical software.

### 2-minute professional introduction

Our project is the Smart Hospital Monitoring System, a local academic prototype for demonstrating a secure monitoring workflow. The problem we addressed is not simply storing patient information. Staff need different access levels, a traceable vital-sign history, clear alert lifecycle actions, and reports that do not expose data carelessly. We therefore divided the project into phases: authentication and RBAC, user management, synthetic patient management, vital signs, alerts, simulation, dashboard, reports, and UI/UX finalization.

The frontend is React with TypeScript and Vite. Firebase provides the local Auth, Firestore, Functions, Hosting, and Storage emulators. The browser is not trusted for sensitive decisions. It calls Cloud Functions, and those Functions re-check the caller's active role, validate the exact request shape, write safe audit metadata, and keep client writes to Firestore denied. The project has three roles: Administrator, Doctor, and Nurse. For example, a Nurse can record a manual reading and acknowledge an alert, while only an Administrator or Doctor can resolve an alert.

To make the presentation realistic, we created a deterministic synthetic dataset with 14 users, 24 fictional patients, 617 readings, 54 alerts, 20 sessions, and 88 audit events. The data is deliberately labeled synthetic and non-clinical. Our strongest message is that we implemented and tested a safe workflow locally; production deployment, real devices, clinical validation, privacy approvals, and hospital integration are future work.

### 5-minute overview outline

1. State the synthetic/non-clinical boundary first.
2. Explain the three users and why permissions differ.
3. Show the layered architecture and trusted Functions boundary.
4. Describe patient, vital, alert, simulation, dashboard, and report workflows.
5. Explain the important safety choices: local emulators, denied direct writes, active claims, audit minimization, and no stored PDFs.
6. Mention testing, deterministic demo data, responsive UI, and honest limitations.
7. Close: “We demonstrated a secure academic workflow, not a deployed clinical product.”

### Memorize these facts

| Topic        | Safe answer                                                                                                             |
| ------------ | ----------------------------------------------------------------------------------------------------------------------- |
| Problem      | Monitoring workflows need role separation, traceable observations, alert follow-up, and safe summaries.                 |
| Solution     | A local, role-aware synthetic workflow using React and Firebase emulators.                                              |
| Users        | Administrator, Doctor, Nurse; access also requires an active account.                                                   |
| Main modules | Users, patients, vital signs, alerts, simulation, dashboard, reports/PDF, system status.                                |
| Strengths    | Defense in depth, deterministic demo data, tests, local safety, responsive interface.                                   |
| Limitations  | No real data, devices, deployment, clinical validation, or hospital integration.                                        |
| Future work  | Approved production environment, device gateway, clinical validation, interoperability, monitoring, and privacy review. |

**Safest final sentence:** “The submitted version proves the local synthetic workflow and security boundaries; it does not claim readiness for real clinical care.”

## 2. Project Overview Questions

**[Basic] What is the project?**  
It is a local Smart Hospital Monitoring System prototype for managing fictional patients, synthetic vital signs, alerts, simulations, dashboards, and reports.

**[Basic] Why did you choose this project?**  
We chose it because monitoring is a meaningful workflow where usability, role boundaries, traceability, and security all matter.

**[Intermediate] What makes it “smart”?**  
It applies repeatable server-side rules to synthetic readings, creates linked alerts, summarizes operational data, and supports deterministic training simulations. It does not claim artificial intelligence or clinical intelligence.

**[Critical] Is it a real hospital system?**  
No. It is an academic, local-emulator demonstration using only synthetic data. It is not connected to a hospital, medical devices, or a production Firebase project.

**[Basic] Why use synthetic data?**  
It lets us demonstrate realistic workflows without handling real patient information or creating privacy risk.

**[Intermediate] Who are the target users?**  
The implemented roles are Administrator, Doctor, and Nurse. Their actions are intentionally different.

**[Trick Question] Is it connected to sensors?**  
No. Values come from manual local entry or controlled synthetic simulation. Real sensor integration is future work.

**[Intermediate] What is the main contribution?**  
The main contribution is a complete, tested, role-aware local workflow rather than an isolated CRUD screen.

**[Intermediate] What is the most difficult part?**  
Keeping permissions, validation, alert rules, audit data, and UI behavior consistent across the frontend, Functions, rules, and tests was one of the hardest parts.

**[Critical] Why is the project useful in Gaza?**  
It is useful as an educational prototype because it can be developed and demonstrated locally with synthetic data and without relying on a production cloud connection. We do not claim it solves real hospital deployment needs yet.

**[Follow-up] Could it run without internet?**  
The local Emulator Suite and local frontend can run on the development machine after dependencies and emulator components are available. Full offline synchronization for real deployment is not implemented.

## 3. Problem, Objectives, Scope, and Requirements

**[Basic] What problem did you address?**  
We addressed the need to demonstrate a safe monitoring workflow: organized synthetic records, controlled readings, clear alerts, role-based actions, and reports.

**[Basic] What are functional requirements?**  
They are actions the system performs, such as signing in, creating a synthetic patient, recording a vital sign, acknowledging an alert, or previewing a report.

**[Basic] What are non-functional requirements?**  
They describe qualities, such as security, responsiveness, accessibility, validation, maintainability, and local-only operation.

**[Intermediate] Give one example of each.**  
Recording a vital sign is functional. Denying direct browser writes to Firestore and validating types is non-functional security behavior.

**[Intermediate] How were requirements prioritized?**  
The repository shows phase-based work: foundation and access control came before data workflows, then alerts, simulations, dashboards, reports, and visual refinement.

**[Critical] Which requirements are outside scope?**  
Real patient records, sensor hardware, clinical approval, production deployment, billing, hospital integration, and medical advice are outside the submitted scope.

**[Intermediate] How did you verify requirements?**  
We used unit tests, emulator integration tests, Firestore/Storage rules tests, browser review, build checks, environment validation, and phase reports.

**[Follow-up] Did requirements change?**  
The phase reports show the system grew iteratively. Later phases added simulation, dashboard, secure reports, and UI refinement while preserving earlier authorization boundaries.

## 4. System Users and RBAC

### Verified permission matrix

| Capability                      | Administrator |           Doctor           |               Nurse               |
| ------------------------------- | :-----------: | :------------------------: | :-------------------------------: |
| Sign in and read synthetic data |      Yes      |            Yes             |                Yes                |
| User management / system status |      Yes      |             No             |                No                 |
| Create patient                  |      Yes      |             No             |                Yes                |
| Update patient                  | Broad fields  | Status + synthetic summary | Ward, bed, status, assigned nurse |
| Archive / restore patient       |      Yes      |             No             |                No                 |
| Record manual vital sign        |      Yes      |             No             |                Yes                |
| Void vital sign                 |      Yes      |             No             |                No                 |
| Read alerts / acknowledge       |      Yes      |            Yes             |                Yes                |
| Resolve alert                   |      Yes      |            Yes             |                No                 |
| Start/stop/run simulation       |      Yes      |             No             |                Yes                |
| Dashboard / reports             |      Yes      |            Yes             |                Yes                |
| Operational user metrics        |   Included    |          Omitted           |              Omitted              |

**[Basic] What is RBAC?**  
Role-Based Access Control means actions are allowed according to the authenticated user’s role.

**[Intermediate] What is the source of truth for a role?**  
The trusted access context is built from Firebase Authentication custom claims, especially `role` and `active`. Firestore profiles mirror useful non-secret account information.

**[Critical] Is hiding a button security?**  
No. Hiding a button improves usability only. Functions and Firestore rules enforce the actual permission.

**[Scenario] What happens when a Nurse tries to resolve an alert?**  
The resolve callable checks the role and returns permission denied. A Nurse can acknowledge but cannot resolve.

**[Scenario] What happens when a Doctor opens User Management?**  
The frontend route guard redirects to the unauthorized page, and the trusted user-management callable also requires an active Administrator.

**[Trick Question] Can a user change role in the browser?**  
They can change visible browser state, but it does not grant server access. The Function checks the signed-in token claims again.

**[Intermediate] What happens when an account becomes inactive?**  
The frontend sends the user to the inactive-account page, and server-side active checks deny protected operations.

**[Advanced] Why omit user metrics from Doctor/Nurse responses?**  
It follows least privilege. The server does not query or return operational user counts for those roles, so this is stronger than only hiding cards in the UI.

**[Critical] How is the last Administrator protected?**  
User-management logic blocks an Administrator from removing their own Administrator role and prevents deactivating or demoting the final active Administrator.

## 5. System Architecture

```mermaid
flowchart LR
  UI[React + TypeScript frontend] --> Auth[Firebase Auth Emulator]
  UI --> CF[Callable Cloud Functions v2]
  CF --> V[Role and request validation]
  V --> DB[Firestore Emulator]
  CF --> A[Safe audit logs]
  CF --> PDF[PDFKit in Functions memory]
  DB --> UI
```

**[Basic] Describe the architecture.**  
The React frontend presents the workflow. Firebase Auth identifies the user. Callable Functions are the trusted layer for protected actions. Firestore stores synthetic documents, and local emulators provide the development environment.

**[Intermediate] What happens after clicking “record vital signs”?**  
The frontend calls a callable Function. The Function checks the active role, validates the exact fields and ranges, verifies the patient, writes a synthetic immutable reading, updates the latest summary, evaluates alerts, and writes safe audit metadata.

**[Critical] Why not write Firestore directly from the frontend?**  
Direct client writes are denied. Keeping writes in Functions prevents the browser from choosing protected fields such as actor identity, timestamps, alert severity, or lifecycle state.

**[Intermediate] What is the trusted boundary?**  
Cloud Functions are the boundary where permissions, request schemas, derived values, and audit behavior are enforced.

**[Advanced] What is idempotency?**  
It means repeating an operation does not create an incorrect duplicate result. For example, deterministic alert IDs prevent duplicate alerts for the same reading and rule.

**[Intermediate] Which layer is authoritative?**  
The server-side Function and Firebase Auth claims are authoritative for protected actions; frontend validation is helpful but not sufficient.

**[Follow-up] How could it scale later?**  
We would redesign bounded scan patterns for larger data, add observability and production security controls, use carefully designed indexes, and validate performance with realistic load testing.

## 6. Technology Stack

| Technology                     | Purpose in the Project              | Why selected                           | Possible alternative         |
| ------------------------------ | ----------------------------------- | -------------------------------------- | ---------------------------- |
| React 19.2.7                   | Component UI                        | Reusable interactive pages             | Vue, Angular                 |
| TypeScript ~6.0.2              | Safer frontend/Functions code       | Catches type mistakes before runtime   | JavaScript                   |
| Vite 8.1.1                     | Frontend dev/build tooling          | Fast development and production build  | Webpack, Next.js             |
| React Router 7.11.0            | SPA routing and guards              | Route-level access control             | TanStack Router              |
| Firebase Auth 12.8.1 client    | Local email/password authentication | Integrates with claims/emulators       | Auth0, Keycloak              |
| Firestore                      | Synthetic document storage          | Flexible documents and Emulator Suite  | PostgreSQL, MySQL            |
| Functions v2 7.0.1             | Trusted callable backend            | Server-side validation and integration | Express/NestJS API           |
| Firebase Admin 13.6.0          | Server Auth/Firestore access        | Trusted SDK operations                 | Server REST client           |
| Firebase Tools 14.27.0         | Local emulator workflow             | Safe local services                    | Docker service stack         |
| PDFKit 0.19.1                  | Server PDF creation                 | Keeps PDF generation trusted           | Puppeteer, browser PDF       |
| Vitest 4.0.16                  | Unit/component tests                | Fast TypeScript-friendly testing       | Jest                         |
| Testing Library                | React behavior tests                | Tests user-facing behavior             | Enzyme                       |
| Playwright 1.61.1              | Local browser review                | Desktop/mobile screenshots             | Cypress                      |
| Font Awesome / Manrope / Inter | Local UI icons/fonts                | No runtime remote asset dependency     | Custom SVG/CSS fonts         |
| Node.js 22 / npm 10            | Runtime/package manager             | Matches project configuration          | Other supported Node version |
| Java JDK 17                    | Local emulator dependency           | Required by Firestore emulator tooling | JDK 21+ with compatible CLI  |

**[Basic] Why React?**  
React helps us build reusable pages, shared state, and responsive components for an SPA.

**[Basic] Why TypeScript instead of JavaScript?**  
It helps catch wrong data shapes, missing fields, and invalid assumptions before the application runs.

**[Basic] What is Vite?**  
Vite is the frontend development server and build tool. It serves the React app during development and creates the production bundle.

**[Critical] Why Firebase instead of SQL?**  
Firebase gave us Auth, Firestore, Functions, and local emulators in one workflow. The trade-off is that Firestore document queries and aggregation patterns need careful bounding and do not behave like relational SQL joins.

**[Intermediate] What is the difference between Firebase and Firestore?**  
Firebase is the wider platform. Firestore is its document database service.

**[Advanced] Why not create PDFs only in the browser?**  
Server generation can revalidate the role and data, construct a controlled filename, and avoid trusting browser-provided report content.

## 7. Firebase and Local Emulators

| Service       | Local URL / port        | Purpose                                       |
| ------------- | ----------------------- | --------------------------------------------- |
| Vite frontend | `http://localhost:5173` | React development UI                          |
| Emulator UI   | `http://localhost:4000` | Inspect local services                        |
| Hosting       | `http://localhost:5000` | Local built frontend hosting                  |
| Functions     | `127.0.0.1:5001`        | Callable/HTTP backend                         |
| Firestore     | `127.0.0.1:8080`        | Local document database                       |
| Auth          | `127.0.0.1:9099`        | Local authentication                          |
| Storage       | `127.0.0.1:9199`        | Local Storage emulator; access remains denied |

**[Basic] What is an emulator?**  
It is a local program that behaves like a Firebase service for development and testing without using a live project.

**[Critical] Is current data stored online?**  
No. The intended project ID is `demo-smart-hospital-gaza`, and the application is designed for local emulators.

**[Intermediate] How does the demo seed prevent production use?**  
It checks the exact demo project ID, requires localhost Auth and Firestore emulators, rejects active application credentials, and requires local Functions when verification needs them.

**[Scenario] What if port 8080 is already in use?**  
The Firestore emulator cannot start. We identify the listener with PowerShell, stop only the known stale local process, then restart.

**[Intermediate] Why is Java required?**  
The Firestore emulator uses Java. The local tooling documentation calls for JDK 17 with the repository-pinned Firebase CLI.

**[Critical] Why did you not deploy?**  
Deployment was outside the approved academic scope. A real deployment requires production configuration, secret management, approvals, monitoring, backups, and clinical/privacy review.

## 8. Authentication and User Management

**[Basic] Where are passwords stored?**  
Firebase Authentication manages passwords. They are not stored in Firestore profiles, audit logs, or callable responses.

**[Intermediate] Why keep a Firestore user profile?**  
It stores non-secret display and management information such as role/status mirrors, while Auth remains responsible for identity and password handling.

**[Critical] What if claims and a profile disagree?**  
Protected server decisions use the Auth claim context. User-management operations synchronize claims and profile mirrors to avoid disagreement.

**[Basic] Who can create users?**  
Only an active Administrator through a trusted callable Function.

**[Intermediate] How does logout work?**  
The frontend signs out through the Auth context/service and protected routes no longer allow access without an authenticated active session.

**[Scenario] Can an Administrator see a password?**  
No. The system does not return or store password material in user documents or audit records.

## 9. Patient Management

**[Basic] Why use `SYN-` patient numbers?**  
They clearly show that a record is synthetic and avoid real national IDs or identifiers.

**[Intermediate] What does a patient record contain?**  
It includes a synthetic code, fictional display name, age band, ward, bed, status, assignments, a synthetic summary, timestamps, actor IDs, and an `isSynthetic` marker.

**[Critical] Why archive instead of delete?**  
Archiving preserves history and auditability. The implementation uses an archived status and `archivedAt` rather than deleting the record.

**[Scenario] Who creates patients?**  
Active Administrators and Nurses can create synthetic patients. Doctors cannot create them in the implemented design.

**[Intermediate] How is active-bed duplication handled?**  
The deterministic demo-data verification checks that active ward/bed pairs are unique. The student should not overclaim a universal runtime bed-conflict transaction unless demonstrating the repository validation directly.

**[Follow-up] Can archived patients appear in historical reports?**  
The report services can read verified synthetic historical patient data; archive means not an active record, not a deletion of history.

## 10. Vital Signs

| Field              | Validation bounds in submitted code |
| ------------------ | ----------------------------------- |
| Heart rate         | 20–220 bpm                          |
| Temperature        | 30–45 C                             |
| Oxygen saturation  | 0–100%                              |
| Systolic pressure  | 40–260 mmHg                         |
| Diastolic pressure | 20–180 mmHg and less than systolic  |

**[Basic] How is a reading recorded?**  
An active Administrator or Nurse calls the trusted record-vital-sign Function with supported fields only.

**[Critical] Are those validation bounds medical thresholds?**  
No. They are technical input-validity limits. Demonstration alert thresholds are separate and are not clinically approved.

**[Intermediate] Why are readings immutable?**  
Keeping the original reading preserves history. An Administrator can void a reading with a reason rather than deleting or rewriting it.

**[Basic] What is the latest summary?**  
`patientVitalSummaries` is a server-maintained, denormalized snapshot of the newest valid reading for quick display.

**[Scenario] What happens after voiding?**  
The reading remains in history with void metadata, and the server maintains the latest valid summary rather than treating the voided value as current.

**[Trick Question] Can a Doctor record a manual reading?**  
Not in the current design. Manual recording is allowed for active Administrators and Nurses.

## 11. Alert Engine

### Verified demonstration rules

| Rule code             | Condition                               | Severity | Example           | Disclaimer                   |
| --------------------- | --------------------------------------- | -------- | ----------------- | ---------------------------- |
| `LOW_OXYGEN`          | oxygen saturation `< 90`                | Critical | 87%               | Demonstration threshold only |
| `HIGH_TEMPERATURE`    | temperature `> 39 C`                    | High     | 39.3 C            | Not clinical advice          |
| `HIGH_HEART_RATE`     | heart rate `> 120`                      | High     | 126 bpm           | Synthetic workflow only      |
| `LOW_HEART_RATE`      | heart rate `< 50`                       | Critical | 45 bpm            | Not clinically validated     |
| `HIGH_BLOOD_PRESSURE` | systolic `>= 180` or diastolic `>= 120` | Critical | 186 mmHg systolic | Demonstration threshold only |
| `LOW_BLOOD_PRESSURE`  | systolic `< 90` or diastolic `< 60`     | High     | 85 mmHg systolic  | Not medical advice           |

**[Basic] How is an alert created?**  
The trusted server evaluates a valid synthetic reading with the centralized evaluator and writes an alert for every matching rule.

**[Critical] Can one reading create several alerts?**  
Yes. The evaluator returns a list, so a reading can match more than one rule.

**[Intermediate] How do you avoid duplicates?**  
The ID is deterministic: reading ID plus rule code. The server skips an existing document and also handles a create race safely.

**[Basic] What is the lifecycle?**  
An alert starts as `new`, can be `acknowledged`, and can be `resolved`.

**[Intermediate] What is the difference between acknowledge and resolve?**  
Acknowledge records that staff saw the alert. Resolve records a final local workflow action and optional safe note. The system does not automatically resolve old alerts merely because a later reading is normal.

**[Scenario] Why can a Nurse acknowledge but not resolve?**  
This demonstrates separation of duties: active Nurses can record that an alert was seen, while final resolution is limited to Administrators and Doctors.

**[Critical] Are the thresholds medically approved?**  
No. They are explicitly demonstration thresholds in `DEMO_ALERT_RULES_V1` and are not a substitute for clinical protocols.

## 12. Synthetic Simulation

**[Basic] Why simulation instead of sensors?**  
Simulation makes the workflow safe, reproducible, and demonstrable without claiming hardware integration.

**[Intermediate] What scenarios exist?**  
`normal`, `fever`, `low_oxygen`, `tachycardia`, `bradycardia`, `hypertension`, `hypotension`, `mixed_critical`, and `random`.

**[Basic] What is a tick?**  
A tick is one requested simulation step that creates one synthetic reading through the trusted workflow.

**[Advanced] Why no long-running Function timer?**  
The browser owns a bounded timer and requests each server tick. Functions validate and process discrete work instead of holding a long-running server timer.

**[Intermediate] Are generated values random?**  
They are deterministic from a seed and tick number. That gives varied but reproducible demonstration values.

**[Scenario] Can a Doctor run a simulation?**  
No. Active Administrators and Nurses can start, tick, and stop simulations; Doctors cannot in the current implementation.

**[Critical] Does simulation bypass validation or alerts?**  
No. It creates a synthetic reading through the same trusted vital-sign and alert path, so the resulting history and alerts follow the existing rules.

## 13. Dashboard

**[Basic] What does the dashboard show?**  
It shows role-aware synthetic patient, vital, alert, simulation, trend, and recent-activity context for 24-hour, 7-day, and 30-day ranges.

**[Intermediate] Why use bounded queries?**  
The dashboard limits collection reads so a page cannot accidentally scan unlimited data. This is appropriate for the academic dataset but needs redesign and performance testing for production scale.

**[Critical] Why omit Admin user metrics from server responses?**  
The Function conditionally includes the `users` block only for an Administrator, reducing unnecessary exposure instead of relying on CSS hiding.

**[Basic] Does it update automatically?**  
The current interface provides refresh behavior. It is not presented as a full real-time bedside monitoring system with device streaming.

**[Follow-up] What happens when data is empty or unavailable?**  
The UI has loading, empty, retry, and error states rather than pretending the data is valid.

## 14. Reports and PDF Export

### Verified report summary

| Report                         | Required filters | Roles     | Main content                                   |
| ------------------------------ | ---------------- | --------- | ---------------------------------------------- |
| Patient Monitoring Summary     | patient, range   | All staff | readings, alerts, sessions, latest summary     |
| Vital Signs History            | patient, range   | All staff | bounded reading history with source/status     |
| Alerts Report                  | range            | All staff | bounded alerts with safe filters               |
| Operational Monitoring Summary | range            | All staff | aggregate metrics; user metrics only for Admin |

**[Basic] How are reports generated?**  
The frontend requests a catalog, preview, or PDF from trusted callable Functions. The server validates filters and reloads bounded synthetic data.

**[Critical] Is a generated PDF stored in Firestore or Storage?**  
No. PDFKit creates it in Function memory, it is returned as a temporary Base64 response, and no PDF/Base64 is persisted in Firestore, audit logs, Storage, or local generated files.

**[Intermediate] Why is Base64 used?**  
It is a transport representation inside the callable response. It is not a storage strategy.

**[Advanced] What limits protect reports?**  
The report data service has hard row and collection-scan limits, exposes truncation information, and validates exact report/filter schemas.

**[Scenario] How are filenames safe?**  
The server generates known report prefixes, optional synthetic patient information, a date, and `.pdf`, then limits the filename length. It does not accept an arbitrary browser filename.

## 15. Data Model

| Collection                               | Purpose                             | Key relationship                          |
| ---------------------------------------- | ----------------------------------- | ----------------------------------------- |
| `users`                                  | Non-secret account profile mirror   | UID and role/status mirror                |
| `patients`                               | Synthetic patient records           | patient ID / `SYN-` code                  |
| `vitalSigns`                             | Immutable synthetic reading history | `patientId`, recorder, timestamps         |
| `patientVitalSummaries`                  | Latest valid reading projection     | document ID is patient ID                 |
| `alerts`                                 | Evaluator-generated alert lifecycle | `patientId`, source reading ID            |
| `simulationSessions`                     | Controlled scenario sessions        | patient ID; processed ticks subcollection |
| `simulationSessions/{id}/processedTicks` | Idempotency records                 | server-only                               |
| `auditLogs`                              | Safe server audit metadata          | actor/target/action, no secrets           |

**[Basic] What is denormalization?**  
It means storing a derived summary separately to read it quickly. Here, the latest vital summary avoids scanning all readings every time.

**[Intermediate] Why use documents and collections?**  
Firestore is a document database. It suits bounded records and references while avoiding one very large patient document.

**[Advanced] Why are indexes needed?**  
Composite indexes support documented patient-and-time queries for vital signs, alerts, and simulation sessions. They make supported query patterns practical.

**[Critical] When would SQL be better?**  
SQL can be better for complex joins, strict relational reporting, and large analytical queries. We selected Firestore for the integrated emulator and Firebase workflow, not because SQL is always worse.

## 16. Security

**[Critical] Is the system secure?**  
It has several implemented security controls and tests, but no academic prototype should claim absolute security. Production would require further review, monitoring, secrets, threat modeling, and external testing.

**[Basic] What is defense in depth here?**  
The UI filters routes, Functions re-check active claims and requests, Firestore rules deny client writes, Storage is deny-all, and audit records are server-written.

**[Critical] What if someone bypasses the frontend?**  
They still reach server guards and Firestore rules. A hidden or modified browser button cannot grant a missing role claim.

**[Intermediate] Can users write directly to Firestore?**  
No. The rules deny client create, update, and delete for users, patients, readings, summaries, alerts, sessions, and audit logs.

**[Basic] Why is Storage deny-all?**  
There is no implemented file-upload workflow, so denying all Storage access is safer than opening an unused service.

**[Advanced] How are unknown fields handled?**  
Validation functions use allow-lists and reject unsupported fields. This prevents a client from supplying server-controlled metadata.

**[Trick Question] What about SQL injection?**  
Firestore is not SQL, so traditional SQL injection is not the relevant issue. We still validate inputs, use trusted SDK operations, and reject unknown fields.

**[Critical] What about XSS and CSRF?**  
The project does not add unsafe HTML rendering or external tracking. Firebase callable Auth uses the signed-in session; production would still require a wider browser-security review and appropriate deployment headers.

## 17. Testing and Quality Assurance

| Check                | Latest documented evidence                                                          |
| -------------------- | ----------------------------------------------------------------------------------- |
| Formatting           | Prettier check passed                                                               |
| Lint/type checking   | Frontend + Functions; one non-blocking existing fast-refresh warning was documented |
| Unit/component tests | 24 frontend and 68 Functions tests in the latest demo-data report                   |
| Reports integration  | Catalog, preview, PDF disclaimer, and filename behavior verified                    |
| Demo integration     | Idempotent seed, selective reset, claims, counts, relationships verified            |
| Rules tests          | Firestore and Storage rules verified; Storage remains deny-all                      |
| Browser review       | Administrator, Doctor, Nurse, desktop/mobile screenshots captured                   |

**[Basic] What is the difference between lint and tests?**  
Lint checks code-quality patterns. Tests execute behavior and verify expected results.

**[Basic] What is an integration test?**  
It checks several parts working together, such as Auth, Functions, Firestore, and client behavior in the local Emulator Suite.

**[Intermediate] Why are unit tests not enough?**  
Unit tests do not prove that claims, emulator configuration, rules, Functions, and the frontend work together correctly.

**[Critical] Were all tests successful?**  
The latest documented verification reports passing checks. We should never claim a future test run passed unless we run it and inspect the result.

**[Follow-up] What warnings remain?**  
The documented frontend build has a large JavaScript chunk advisory, and the lint report notes a non-blocking React fast-refresh warning. These are quality concerns, not proof of a functional failure.

## 18. UI/UX, Responsiveness, and Accessibility

**[Basic] Why two fonts?**  
Manrope and Inter are locally bundled to create readable hierarchy without a runtime request to remote font providers.

**[Basic] Why Font Awesome?**  
It provides consistent SVG icons; only selected icons are imported rather than loading an external icon service.

**[Intermediate] What accessibility features exist?**  
The UI includes semantic landmarks, labels, clear focus states, skip link behavior, keyboard support, status text with color, dialogs, Escape dismissal for the mobile drawer, and reduced-motion support.

**[Scenario] What happens on mobile?**  
The desktop rail becomes a contained mobile drawer, and Escape can close it. The project includes local 390 px browser review evidence.

**[Critical] What is not proven?**  
The review improves confidence but is not a formal accessibility certification or a complete usability study with clinical users.

## 19. Demo Data

**[Basic] What is the dataset version?**  
`SMART_HOSPITAL_DEMO_DATA_V1`.

**[Basic] What does it contain?**  
14 users, 24 fictional patients, 617 readings including 12 voided records, 54 alerts, 20 simulation sessions, and 88 audit events.

**[Intermediate] How are the alerts distributed?**  
The manifest records 12 New, 15 Acknowledged, and 27 Resolved alerts, with 33 High and 21 Critical demonstration alerts.

**[Intermediate] How do you prevent duplicate seed data?**  
The seed uses stable IDs and a tag/version. Rerunning it updates the same records rather than creating new duplicates.

**[Critical] What does reset delete?**  
Only records and Auth users carrying `SMART_HOSPITAL_DEMO_DATA_V1`. The integration test proves an untagged synthetic sentinel is preserved.

**[Scenario] How do you prepare the defense demo?**  
Start emulators and frontend, then run `npm.cmd run demo:prepare`. It resets tagged data, seeds it, verifies it, and refreshes the manifest.

## 20. Development Process and Teamwork

**[Basic] What methodology did you use?**  
The repository shows a phase-based iterative approach. Each phase added a bounded feature and its verification/documentation before moving on.

**[Intermediate] Why work in phases?**  
It reduced risk. Authentication and permissions were established before patient, vital, alert, report, and presentation features depended on them.

**[Basic] What is a commit?**  
A commit is a recorded Git checkpoint with a message that describes a coherent change.

**[Critical] What was your individual contribution?**  
“I worked as part of the team. My role included contributing to implementation, testing, documentation, and project preparation. Work was divided and reviewed collaboratively.” Do not invent a more precise responsibility unless the team confirms it.

**[Critical] Did AI tools contribute?**  
“We used modern development assistance tools for code review, troubleshooting, documentation, and productivity. The team remained responsible for requirements, review, running the system, testing, fixing issues, and understanding the submitted implementation.”

## 21. Local Running and Troubleshooting

### Exact local commands

```powershell
Set-Location 'G:\Smart-Hospital-Monitoring-System'
npm.cmd run install:all
npm.cmd run validate:env
# Terminal 1
npm.cmd run emulators
# Terminal 2
npm.cmd run dev:frontend
# Then
npm.cmd run demo:prepare
```

**[Basic] How many terminals are needed?**  
Normally two: one for emulators and one for Vite. The preparation command can run in another terminal or after one terminal is free.

**[Scenario] What if the frontend is blank?**  
Confirm the Vite URL, check browser errors, confirm emulators are ready, and run `npm.cmd run validate:env`.

**[Scenario] What if reports are temporarily unavailable?**  
Wait for Functions emulator cold start, retry once, and check the emulator terminal. Do not claim a report is complete if the callable has not returned.

**[Scenario] What if credentials fail?**  
Confirm local emulators are running, use only the documented local demo accounts, and rerun `npm.cmd run demo:prepare` if the data was reset.

### Defense Day Startup Checklist

1. Confirm Node 22, npm, Java, and `node_modules` are available.
2. Ensure documented ports are free.
3. Start emulators and wait for “ready.”
4. Start Vite and open localhost.
5. Run `demo:prepare`; read its verified counts.
6. Sign in as Administrator first.
7. Keep the demo guide/walkthrough open locally.
8. Do not run deployment, login, billing, or production commands.
9. If an interactive action changes the story, rerun `demo:prepare`.
10. End by stating the synthetic/non-clinical boundary.

## 22. Limitations and Future Work

**[Critical] Can a hospital use it today?**  
No. It is a local academic prototype, not a certified or clinically validated product.

**[Basic] What is the highest-priority future work?**  
Before adding advanced features, we would need approved production architecture, security/privacy governance, reliable operations, and clinical validation.

**[Intermediate] How could sensors be added?**  
Through an approved authenticated gateway that validates device identity, data integrity, rate limits, consent, and monitoring. It must not let devices bypass trusted validation.

**[Advanced] How would you support thousands of patients?**  
We would redesign aggregate queries and data retention, use scalable reporting pipelines, load-test, add observability, and avoid current bounded collection scan assumptions.

**[Trick Question] Why not add AI diagnosis?**  
Diagnosis is outside scope and creates clinical, ethical, validation, and regulatory responsibilities. Predictive work would require approved data and medical oversight.

## 23. Critical and Trick Questions

1. **[Trick Question] Is this only CRUD?** — No. CRUD is present, but trusted validation, claims, immutable history, alert rules, lifecycle actions, simulation, bounded reports, PDF controls, and rules tests add workflow behavior.
2. **Why call it smart without IoT?** — “Smart” refers to structured monitoring logic and synthetic decision workflow; we do not claim live IoT integration.
3. **Can you prove it scales?** — No; we prove a bounded local prototype. Production scalability needs load testing and redesigned data access.
4. **Can you prove it is fully secure?** — No absolute claim. We can show implemented layered controls and tests.
5. **Why Firebase rather than PostgreSQL?** — Integrated Auth/Functions/emulators suited the academic local workflow; SQL remains a valid alternative for relational analytics.
6. **What happens if Firebase is unavailable?** — Local features depending on emulators cannot operate; real deployment would need resilience planning.
7. **Why should anyone trust synthetic results?** — They should trust them only as demonstration workflow evidence, never as clinical evidence.
8. **Is the system real time?** — It supports refreshable local workflow data and simulation ticks; it is not a real device-streaming real-time system.
9. **Why not deploy?** — Deployment was not approved or in scope; safety and production governance come first.
10. **Why can a Doctor not record manual readings?** — That is the submitted role design; Admin/Nurse recording demonstrates a deliberate workflow boundary.
11. **Could Functions be a bottleneck?** — At scale, yes; current bounded callables are appropriate for the prototype but require capacity design later.
12. **Why return Base64 PDF?** — It transports a temporary generated file in the callable response; it is not persisted.
13. **Why is the JavaScript bundle large?** — The build reports a chunk advisory. Code splitting is future improvement.
14. **Could a user manipulate frontend responses?** — They can manipulate their browser, but server authorization and Firestore rules remain authoritative.
15. **What if two users edit a patient?** — The current project does not claim advanced conflict resolution; production needs concurrency/versioning design.
16. **Are audit logs complete?** — They cover implemented server actions safely, not every imaginable event or a certified forensic audit system.
17. **Can clients modify audit logs?** — No; Firestore rules deny all client access.
18. **Why no real-time listener?** — The project uses trusted callable workflows and bounded refreshable views; device-streaming real time is future work.
19. **Why no MQTT?** — No real device gateway is implemented, so MQTT would be unsupported complexity.
20. **Why not SQL transactions?** — Firestore and Firebase were selected for this prototype; transaction/concurrency design would be reconsidered for production.
21. **What is your strongest evidence it works?** — The combination of local emulator integration, rules tests, unit tests, browser review, demo data verification, and documentation.
22. **What is the weakest part?** — Production readiness: real-device integration, clinical validation, scale, operations, and governance are deliberately outside scope.
23. **What would fail first at scale?** — Current bounded aggregation/report patterns would need redesign for much larger collections.
24. **What if asked to change code live?** — Explain the intended change, identify the trusted layer, and avoid making unreviewed production claims or unsafe changes during defense.
25. **What if the demo fails?** — Use the local troubleshooting checklist, retry cold Functions once, rerun `demo:prepare`, and explain the fallback honestly.
26. **What if a user has no role claim?** — Route guards and Functions deny protected access because active known-role claims are required.
27. **Can alert severity be edited?** — No. Severity comes from the evaluator and is immutable classification data.
28. **Why not delete wrong readings?** — Voiding preserves traceability and allows reports to show safe void information.
29. **How do you know tests are correct?** — Tests improve confidence but can contain mistakes; we use multiple layers and manual review rather than claiming perfection.
30. **Could local credentials be used in production?** — No. They are explicitly local-emulator-only synthetic credentials.
31. **Why use custom claims?** — They let trusted server and Firestore rules check a signed-in user’s role and active status.
32. **What is the biggest privacy decision?** — Never using real patient data and keeping all work local.
33. **Why deny Storage?** — There is no justified upload requirement, so least privilege means no access.
34. **Does a normal reading resolve an alert?** — No automatic resolution exists; authorized staff perform the lifecycle action.
35. **What is the difference between a dashboard and a report?** — Dashboard is an operational overview; reports are structured, bounded previews/PDFs with validated filters.
36. **Why have both profile and claim?** — Claims enforce authorization; profile supports managed display/search metadata without storing credentials.
37. **Can an inactive Administrator remain in Auth?** — The design represents inactive status but protected access requires `active: true`.
38. **What is one ethical risk?** — Presenting synthetic threshold behavior as clinical advice; we avoid that with visible disclaimers.
39. **What production protection is missing?** — Approved secrets, monitoring, backups, incident response, security assessment, compliance, and clinical governance.
40. **What should you never claim?** — Never say it diagnoses patients, connects to real hospital devices, contains real records, or is ready for clinical deployment.

## 24. Code-Level Questions

| File                                               | What to recognize         | Likely examiner question             | Safe answer                                                                           |
| -------------------------------------------------- | ------------------------- | ------------------------------------ | ------------------------------------------------------------------------------------- |
| `frontend/src/auth/AuthContext.tsx`                | Shared Auth state         | Why use context?                     | It gives protected pages one consistent session/role state.                           |
| `frontend/src/auth/RequireAuth.tsx`                | Login/inactive redirect   | What does it protect?                | It blocks protected routes until session state is known and redirects inactive users. |
| `frontend/src/auth/RequireRole.tsx`                | UI role route guard       | Is it the only guard?                | No; it is a UX layer and Functions remain authoritative.                              |
| `frontend/src/auth/routePermissions.ts`            | Route matrix/navigation   | Why centralize routes?               | It keeps route and navigation role rules consistent.                                  |
| `functions/src/auth/accessContext.ts`              | Token context builder     | What is trusted?                     | Auth token claims, especially active role, are used for protected actions.            |
| `functions/src/users/userManagement.ts`            | User lifecycle            | How is last Admin protected?         | It checks active Admin counts and blocks unsafe self/final-admin changes.             |
| `functions/src/patients/patientValidation.ts`      | Patient input checks      | Why validate server side?            | Browser input is untrusted and unknown fields must be rejected.                       |
| `functions/src/patients/patientManagement.ts`      | Role field limits         | How can roles edit different fields? | The server chooses allowed fields by role and compares attempted changes.             |
| `functions/src/vitalSigns/vitalSignValidation.ts`  | Measurement checks        | How is BP validated?                 | Both values have bounds and systolic must exceed diastolic.                           |
| `functions/src/vitalSigns/vitalSignManagement.ts`  | Immutable vital workflow  | Why not direct writes?               | It controls metadata, summary updates, and alert generation.                          |
| `functions/src/alerts/evaluateVitalSigns.ts`       | Pure rule evaluator       | Where are thresholds?                | In one reusable server-side evaluator, not in the browser.                            |
| `functions/src/alerts/alertManagement.ts`          | Lifecycle/idempotent IDs  | How avoid duplicate alerts?          | The reading/rule ID is deterministic and create is guarded.                           |
| `functions/src/simulation/simulationScenarios.ts`  | Seeded scenarios          | Why deterministic?                   | The same seed/tick gives reproducible synthetic values.                               |
| `functions/src/simulation/simulationManagement.ts` | Start/tick/stop           | Why browser timer?                   | Functions process bounded ticks; they do not hold long timers.                        |
| `functions/src/dashboard/dashboardManagement.ts`   | Aggregation               | Why `users?` optional?               | It is only populated for Admin responses.                                             |
| `functions/src/reports/reportValidation.ts`        | Exact report schemas      | Why reject extra filters?            | It prevents callers from influencing unsupported server queries.                      |
| `functions/src/reports/reportDataService.ts`       | Bounded report building   | What is truncation?                  | It tells the user a safe configured row/scan limit was reached.                       |
| `functions/src/reports/pdf/reportPdf.ts`           | PDFKit/filename           | Why server PDF?                      | It reuses validated server data and creates a safe filename.                          |
| `firestore.rules`                                  | Client read/write limits  | Can a client write alerts?           | No; all client writes are denied.                                                     |
| `scripts/demo-data/demo-data.mjs`                  | Emulator guard/seed/reset | Why tag demo records?                | Tags support deterministic verification and selective reset.                          |
| `frontend/src/ui/ToastProvider.tsx`                | Accessible feedback       | Why not only color?                  | Text and accessible status feedback communicate meaning.                              |
| `tests/rules/firestore.rules.test.ts`              | Rules verification        | Why test rules?                      | A UI test cannot prove a direct client write is denied.                               |

## 25. Demonstration Scenarios

### A. Administrator overview

1. Sign in as the local Administrator. Say: “This is the local synthetic dashboard.”
2. Show 24-hour, 7-day, and 30-day ranges. Say: “Aggregation is server-generated and bounded.”
3. Open Users. Say: “Only Administrators have this management route.”
4. Open a stable patient `SYN-000101`. Say: “This is fictional demonstration data.”
5. Open `SYN-000113` for active-alert context. Say: “Alerts are linked to readings and rules.”
6. Open Reports and preview Operational Monitoring Summary. Say: “User metrics are included only for Admin.”
7. Generate PDF. Say: “The PDF is generated in Function memory and is not stored.”

### B. Doctor boundary

1. Sign in as Doctor.
2. Show Dashboard and Reports. Say: “Doctor receives clinical operational context, not user-account metrics.”
3. View patient history and alert.
4. Acknowledge and resolve an alert if the demo baseline allows. Say: “Resolution is permitted for Doctor.”
5. Try `/users`. Say: “The route is denied; server user callables are also denied.”

### C. Nurse workflow

1. Sign in as Nurse.
2. Create a synthetic patient or show the form.
3. Record a valid manual reading. Say: “The server adds actor/timestamp metadata.”
4. Start a synthetic simulation. Say: “A tick enters the same trusted vital/alert path.”
5. Acknowledge an alert.
6. Attempt resolution only as a permission demonstration. Say: “Nurse is correctly denied resolution.”

### D. Security branch

1. Explain inactive account behavior without exposing credentials.
2. Open a denied route as a non-Admin.
3. Explain that direct Firestore writes are denied by rules.
4. Show synthetic/non-clinical labels.
5. Say: “Frontend hiding is not our security boundary; Functions and rules are.”

### E. Failure-recovery branch

1. If data is empty, run `npm.cmd run demo:prepare`.
2. If a callable is slow, wait for cold start and retry once.
3. If 8080 is occupied, identify and stop only the known stale process.
4. If login fails, verify the local emulators and demo preparation.
5. If a report fails, show the retry/error state and explain that no false PDF is produced.

## 26. Rapid-Fire Questions

1. **What is React?** A component library for the frontend UI.
2. **What is TypeScript?** JavaScript with static type checking.
3. **What is Vite?** The frontend dev server and build tool.
4. **What is Firebase?** A platform with Auth, database, Functions, hosting, and emulators.
5. **What is Firestore?** Firebase’s document database.
6. **What is RBAC?** Role-Based Access Control.
7. **What is a custom claim?** Signed Auth-token metadata such as role and active status.
8. **What is an emulator?** A local simulation of a cloud service.
9. **What is a callable Function?** A trusted backend endpoint invoked by the app SDK.
10. **What is a synthetic patient?** A fictional record used only for demonstration.
11. **What is immutable history?** Original readings are preserved rather than edited/deleted.
12. **What is voiding?** Marking an incorrect reading invalid with metadata, not deleting it.
13. **What is idempotency?** Repeating an action safely without unwanted duplicates.
14. **What is a bounded query?** A query limited to a safe maximum result size.
15. **What is a soft delete?** Preserving a record by marking it archived.
16. **What is a Blob?** Binary data handled by the browser.
17. **What is Base64?** Text encoding used here for temporary PDF transport.
18. **What is PDFKit?** The Node library used for server PDF generation.
19. **What is Vitest?** The project’s test runner.
20. **What is Playwright?** Browser automation used for local review screenshots.
21. **What is a security rule?** Firestore/Storage policy enforced against client requests.
22. **What is an index?** A database structure that supports a query pattern.
23. **What is an audit log?** Safe record of an implemented server action.
24. **What is denormalization?** Storing a useful derived copy for fast reads.
25. **What is responsive design?** UI that adapts to different screen widths.
26. **What is accessibility?** Designing so more people can use the system.
27. **What is a smoke test?** A broad basic check that key behavior starts and works.
28. **What is a regression test?** A test that protects previously working behavior.
29. **What is Auth?** Identity and sign-in management.
30. **What is authorization?** Deciding what an identified user may do.
31. **What is least privilege?** Give only access necessary for a role.
32. **What is defense in depth?** More than one independent security layer.
33. **What is a route guard?** UI logic that protects navigation.
34. **What is server-side validation?** The backend checks input before acting.
35. **What is an alert rule?** A condition that creates a demonstration alert.
36. **What is alert acknowledgement?** Recording that active staff saw an alert.
37. **What is alert resolution?** Authorized final lifecycle action with a safe note.
38. **What is a tick?** One controlled simulation step.
39. **What is a session?** A record of a simulation run.
40. **What is a latest summary?** The newest valid reading projection.
41. **What is a status?** A controlled value such as active, archived, valid, or resolved.
42. **What is a schema?** The allowed structure of a data request/document.
43. **Why reject unknown fields?** To block client control of protected metadata.
44. **Why use server timestamps?** To avoid trusting browser time.
45. **Why use synthetic flags?** To prove reads and seeds are demonstration-only.
46. **What is `SYN-000101`?** A fictional stable patient code.
47. **What is `DEMO_ALERT_RULES_V1`?** The version name for demonstration alert rules.
48. **What is `SMART_HOSPITAL_DEMO_DATA_V1`?** The selective seed tag/version.
49. **What is an active account?** An Auth claim state required for protected access.
50. **What is an inactive account?** A user who cannot access protected workflows.
51. **Who manages users?** Active Administrators only.
52. **Who records manual vitals?** Active Administrators and Nurses.
53. **Who voids readings?** Active Administrators only.
54. **Who resolves alerts?** Active Administrators and Doctors.
55. **Who runs simulations?** Active Administrators and Nurses.
56. **Who gets user metrics?** Administrators only.
57. **Can a Nurse create a patient?** Yes, in the synthetic workflow.
58. **Can a Doctor create a patient?** No, not in this implementation.
59. **Can a client write an alert document?** No.
60. **Can a client read audit logs?** No.
61. **Can a client use Storage?** No; it is deny-all.
62. **Is the PDF stored?** No.
63. **Are passwords in Firestore?** No.
64. **Is the project deployed?** No.
65. **Is there real patient data?** No.
66. **Are thresholds clinical advice?** No.
67. **Can one reading create multiple alerts?** Yes.
68. **Does a normal value auto-resolve an alert?** No.
69. **Why use deterministic IDs?** To prevent duplicate seed/alert records.
70. **What is a composite index?** An index over more than one field.
71. **What does `isSynthetic` mean?** The document is demonstration-only.
72. **What is the Emulator UI port?** 4000.
73. **What is Firestore’s port?** 8080.
74. **What is Auth’s port?** 9099.
75. **What is Functions’ port?** 5001.
76. **What is Vite’s normal port?** 5173.
77. **What is local Hosting’s port?** 5000.
78. **What is Storage’s port?** 9199.
79. **What Node version is required?** Node 22.
80. **Why Java?** Firestore emulator support.
81. **What does Prettier do?** Checks/formats consistent code style.
82. **What does ESLint do?** Finds code-quality issues.
83. **What does TypeScript catch?** Type and interface mistakes.
84. **What does a build prove?** The project compiles into production assets.
85. **What does environment validation do?** Checks local safety/configuration expectations.
86. **What does a rule test prove?** A client request is allowed or denied by rules.
87. **What is a cold start?** Initial local Function startup delay.
88. **What is a retry state?** UI that lets the user safely try a failed load again.
89. **What is reduced motion?** Respecting users who prefer less animation.
90. **What is a focus state?** Visible keyboard navigation indicator.
91. **What is Escape dismissal?** Closing the mobile drawer with Escape.
92. **What is a local font?** A bundled font without remote runtime fetch.
93. **What is a SPA?** One web application that changes routes without full page reloads.
94. **What is serverless here?** Functions run as callable backend handlers, not a manually managed server.
95. **What is a production safeguard?** A check that refuses unsafe deployment conditions.
96. **What is data minimization?** Store only what is needed for the feature.
97. **What is an operational report?** A bounded summary of system activity and counts.
98. **What is a disclaimer?** Text that states the academic, synthetic, non-clinical boundary.
99. **What is the safest claim?** The local workflow was implemented and verified; it is not clinical deployment.
100. **What should you do when unsure?** State the verified main idea and offer to check the exact source detail rather than guessing.

## 27. Glossary

**Authentication:** proving who the user is.  
**Authorization:** deciding what that user may do.  
**Callable Function:** SDK-invoked trusted backend endpoint.  
**Claim:** signed token data used for role/active checks.  
**Collection/document:** Firestore’s grouping and record model.  
**Emulator:** local implementation of a Firebase service.  
**Firestore rule:** client-access policy.  
**Idempotent:** safe to repeat without unwanted duplicates.  
**Immutable:** preserved instead of changed/deleted.  
**Lifecycle:** permitted states of an item over time.  
**Local-first:** designed to run in the local development environment.  
**PDF transport:** returning generated PDF bytes temporarily to the browser.  
**RBAC:** permissions based on role.  
**Schema validation:** checking allowed fields, types, and values.  
**Synthetic:** fictional, demonstration-only information.  
**Timestamp:** recorded time controlled by the server when needed.  
**Truncation:** a safe result limit was reached.  
**Trusted boundary:** backend layer that enforces security decisions.  
**Void:** keep a reading but mark it invalid with safe metadata.

## 28. Questions to Confirm with the Team

1. What were each team member’s exact approved responsibilities?
2. What names and project title should appear in the official defense slides?
3. What is the exact branch and commit to present on defense day?
4. Are the local demo credentials still the approved ones for the presentation machine?
5. Which teammate should answer deeper frontend, Firebase, report, or UI questions?
6. Which demonstration actions are safest without changing the prepared story?
7. Are any known local-machine Java/port issues expected?
8. Is a production deployment proposed, or should it be described only as future work?
9. Is Arabic localization planned or explicitly out of scope for the submitted version?
10. Which current warning/limitation should be mentioned proactively?
11. Who will operate the demo and who will explain architecture?
12. Has the team agreed on an academically honest explanation of tool/AI assistance?

## 29. Final Night Revision Sheet

### 20 facts to memorize

1. Local, synthetic, non-clinical academic prototype.
2. No real patients, sensors, hospital connection, or deployment.
3. React + TypeScript + Vite frontend.
4. Firebase Auth, Firestore, Functions v2, and local emulators.
5. Roles are Admin, Doctor, Nurse.
6. Access also requires `active: true`.
7. Functions are the trusted write boundary.
8. Client Firestore writes are denied.
9. Storage is deny-all.
10. Vitals are immutable; Admin voids rather than deletes.
11. Alerts are server-evaluated.
12. Nurse acknowledges; Admin/Doctor resolve.
13. Simulation uses deterministic bounded ticks.
14. Dashboard user metrics are Admin-only server data.
15. All four reports are available to active staff.
16. PDF is generated server-side and not stored.
17. Demo tag is `SMART_HOSPITAL_DEMO_DATA_V1`.
18. Demo: 14 users, 24 patients, 617 readings, 54 alerts.
19. Tests include unit, integration, rules, browser review, build, and environment checks.
20. Never claim clinical approval or production readiness.

### 10 permissions

Admin manages users; Admin/Nurse create patients; Doctor updates only status/summary; Admin archives/restores; Admin/Nurse record vitals; Admin voids; all acknowledge alerts; Admin/Doctor resolve; Admin/Nurse simulate; all use reports.

### 10 commands

`npm.cmd run install:all`; `npm.cmd run validate:env`; `npm.cmd run emulators`; `npm.cmd run dev:frontend`; `npm.cmd run demo:prepare`; `npm.cmd run demo:verify`; `npm.cmd run demo:reset`; `npm.cmd run test`; `npm.cmd run test:rules`; `npm.cmd run build`.

### 10 limitations

No real sensors; no real records; no production deployment; no clinical validation; no medical-device certification; no hospital integration; no full offline sync; no completed Arabic localization claim; bundle-size advisory; small-scale academic performance evidence.

### 10 strong points

Local safety; synthetic data; RBAC; defense in depth; immutable history; deterministic alerts/simulation; safe PDF flow; audit minimization; automated tests; responsive accessible UI.

### 10 dangerous statements to avoid

“It diagnoses patients”; “it is clinically accurate”; “it is deployed”; “it uses real records”; “it has real IoT”; “it is fully secure”; “it scales to any hospital”; “the UI alone enforces permissions”; “PDFs are stored safely in Firestore”; “I personally built every part.”

### 10 safe sentences when unsure

1. “I do not want to give an inaccurate answer; the main implemented idea is…”
2. “That is not part of the submitted version; it is future work.”
3. “The current system demonstrates the workflow locally with synthetic data.”
4. “The trusted Function, not the browser, enforces that decision.”
5. “The exact implementation detail is documented in the source; I would verify it rather than guess.”
6. “Those thresholds are demonstrations, not clinical guidance.”
7. “We chose this trade-off for the academic local scope.”
8. “The test gives evidence, not a claim of zero bugs.”
9. “Production would require approvals and additional controls.”
10. “I worked with the team and will not invent individual responsibilities.”

## 30. Mock Interview

**Supervisor:** What did you build?  
**Student:** We built a local, synthetic Smart Hospital Monitoring System prototype with role-aware monitoring workflows.  
**Supervisor Follow-up:** Is it a real hospital product?  
**Student:** No. It is academic, non-clinical, and not deployed or connected to real devices.

**Supervisor:** Why did you choose this topic?  
**Student:** It lets us combine workflow design, security, data history, alerts, and reporting in one meaningful project.  
**Supervisor Follow-up:** What problem is more important than CRUD here?  
**Student:** Making sure the right role performs the right action and that important history is traceable.

**Supervisor:** Why React?  
**Student:** React helped us create reusable pages and an SPA interface.  
**Supervisor Follow-up:** Why TypeScript?  
**Student:** It catches mismatched data structures before runtime.

**Supervisor:** Why Firebase?  
**Student:** It integrated Auth, Firestore, Functions, and local emulators for our scope.  
**Supervisor Follow-up:** Is Firestore always better than SQL?  
**Student:** No. SQL can be better for complex relational analytics; Firebase suited our integrated local prototype.

**Supervisor:** Explain the three roles.  
**Student:** Admin manages users and high-privilege actions, Doctor reviews and resolves alerts, and Nurse records/acknowledges and runs simulation.  
**Supervisor Follow-up:** Can a Nurse resolve?  
**Student:** No, the server denies that action.

**Supervisor:** Is hiding a button security?  
**Student:** No. It is only usability. Functions and Firestore rules enforce permissions.  
**Supervisor Follow-up:** What if a user calls the Function manually?  
**Student:** The Function checks active Auth claims again.

**Supervisor:** Where are passwords stored?  
**Student:** Firebase Authentication manages them; they are not stored in Firestore or audit logs.  
**Supervisor Follow-up:** Can Admin read a password?  
**Student:** No.

**Supervisor:** Why have user profiles and claims?  
**Student:** Claims enforce authorization; profiles hold non-secret management/display information.  
**Supervisor Follow-up:** Which one is trusted for protected actions?  
**Student:** The active Auth claim context.

**Supervisor:** Describe patient creation.  
**Student:** Admin or Nurse submits a validated synthetic record to a callable Function.  
**Supervisor Follow-up:** Why not browser write?  
**Student:** The server controls metadata and checks role and schema.

**Supervisor:** Why archive patients?  
**Student:** Archive preserves synthetic history instead of deleting it.  
**Supervisor Follow-up:** Can Doctor archive?  
**Student:** No; that is Administrator-only.

**Supervisor:** Who records vital signs?  
**Student:** Active Admin or Nurse.  
**Supervisor Follow-up:** Can Doctor record one?  
**Student:** Not in the submitted permission design.

**Supervisor:** How do you validate blood pressure?  
**Student:** Both values have technical bounds and systolic must be greater than diastolic.  
**Supervisor Follow-up:** Are these clinical rules?  
**Student:** No; they are input-validity limits.

**Supervisor:** Why not delete an incorrect reading?  
**Student:** We void it to preserve history and traceability.  
**Supervisor Follow-up:** Who can void?  
**Student:** Administrator only.

**Supervisor:** How is an alert created?  
**Student:** The trusted evaluator runs after a valid synthetic reading and creates one alert per matching rule.  
**Supervisor Follow-up:** Can it create two alerts?  
**Student:** Yes, if two rule conditions match.

**Supervisor:** Are the thresholds medically approved?  
**Student:** No. They are clearly demonstration thresholds.  
**Supervisor Follow-up:** Why include them?  
**Student:** To demonstrate alert workflow, not diagnosis.

**Supervisor:** How avoid duplicate alerts?  
**Student:** The alert ID combines the reading ID and rule code.  
**Supervisor Follow-up:** What principle is that?  
**Student:** Idempotency.

**Supervisor:** What is acknowledge versus resolve?  
**Student:** Acknowledge means staff saw it; resolve is an authorized final workflow action.  
**Supervisor Follow-up:** Does normal data auto-resolve it?  
**Student:** No, not in the current implementation.

**Supervisor:** Why add simulation?  
**Student:** It makes the system demonstrable without real devices and creates reproducible training data.  
**Supervisor Follow-up:** Is it random?  
**Student:** It is deterministic from a seed and tick.

**Supervisor:** Why browser-owned ticks?  
**Student:** Functions handle bounded secure work; they do not hold a long timer.  
**Supervisor Follow-up:** Does it bypass alerts?  
**Student:** No, it uses the existing vital and alert workflow.

**Supervisor:** What does the dashboard do?  
**Student:** It gives role-aware bounded operational summaries for 24 hours, 7 days, or 30 days.  
**Supervisor Follow-up:** Why no user metrics for Nurse?  
**Student:** The server omits them to follow least privilege.

**Supervisor:** What is a bounded query?  
**Student:** It has a maximum read/result size.  
**Supervisor Follow-up:** Is that enough for a huge hospital?  
**Student:** No; large-scale aggregation needs redesigned architecture and load testing.

**Supervisor:** Name the reports.  
**Student:** Patient Monitoring Summary, Vital Signs History, Alerts Report, and Operational Monitoring Summary.  
**Supervisor Follow-up:** Who can access them?  
**Student:** All active staff roles, with Admin-only operational user metrics.

**Supervisor:** How is the PDF protected?  
**Student:** The server validates data, generates it with PDFKit in memory, returns it temporarily, and does not store it.  
**Supervisor Follow-up:** Why not store Base64 in Firestore?  
**Student:** That would be unnecessary, costly, and unsafe for this design.

**Supervisor:** What collections do you use?  
**Student:** Users, patients, vital signs, latest summaries, alerts, simulation sessions, processed ticks, and audit logs.  
**Supervisor Follow-up:** Why separate summary?  
**Student:** It makes the current valid reading fast to display.

**Supervisor:** What do rules do?  
**Student:** They restrict direct client access. Client writes are denied, audit logs are server-only, and Storage is deny-all.  
**Supervisor Follow-up:** Are rules your only protection?  
**Student:** No; we also use Auth claims and callable validation.

**Supervisor:** What did you test?  
**Student:** Formatting, linting, strict TypeScript, unit/component tests, emulator integration, rules tests, browser review, build, and environment validation.  
**Supervisor Follow-up:** Does passing tests prove no bugs?  
**Student:** No; it increases confidence but does not prove perfection.

**Supervisor:** What demo data exists?  
**Student:** 14 users, 24 fictional patients, 617 readings, 54 alerts, 20 simulation sessions, and 88 audit events.  
**Supervisor Follow-up:** Is it real?  
**Student:** No, every record is synthetic and local-only.

**Supervisor:** What happens if seeding runs twice?  
**Student:** Stable IDs update the same tagged data, so it does not create unintended duplicates.  
**Supervisor Follow-up:** What does reset remove?  
**Student:** Only records tagged with the demo-data version.

**Supervisor:** Why local emulators?  
**Student:** They let us test a complete Firebase workflow without a real project, billing, or real data.  
**Supervisor Follow-up:** What is the demo project ID?  
**Student:** `demo-smart-hospital-gaza`.

**Supervisor:** What if port 8080 is used?  
**Student:** Firestore cannot start; we identify and stop only the known stale local process.  
**Supervisor Follow-up:** Why not change it casually?  
**Student:** The documented configuration and clients expect the verified ports.

**Supervisor:** What is the biggest limitation?  
**Student:** It is not clinically validated or production-ready.  
**Supervisor Follow-up:** What comes first before deployment?  
**Student:** Governance, security, privacy, operational design, and clinical validation.

**Supervisor:** Does it use AI?  
**Student:** It uses rule-based synthetic monitoring, not diagnostic AI.  
**Supervisor Follow-up:** Could ML be added?  
**Student:** Only later with approved data, validation, ethics, and medical oversight.

**Supervisor:** What was difficult technically?  
**Student:** Aligning claims, Functions, Firestore rules, synthetic data, lifecycle logic, and tests consistently.  
**Supervisor Follow-up:** How did phases help?  
**Student:** They let us verify trusted foundations before adding dependent modules.

**Supervisor:** Did you work alone?  
**Student:** No, I worked as part of the team, and work was divided and reviewed collaboratively.  
**Supervisor Follow-up:** What exactly did you do?  
**Student:** I will describe only responsibilities the team has confirmed, plus my contribution to implementation, testing, documentation, and preparation.

**Supervisor:** Did you use development assistance tools?  
**Student:** We used modern tools for review, troubleshooting, documentation, and productivity, while the team remained responsible for requirements, verification, corrections, and understanding the final work.  
**Supervisor Follow-up:** Did tools replace your responsibility?  
**Student:** No.

**Supervisor:** What if the demo fails?  
**Student:** I use the local checklist: emulator readiness, ports, Vite, demo preparation, then a safe retry.  
**Supervisor Follow-up:** What if it still fails?  
**Student:** I explain the verified architecture and evidence honestly rather than inventing a result.

**Supervisor:** Give your final defense statement.  
**Student:** We delivered a tested local synthetic workflow with clear role boundaries and security controls, while being honest that real clinical deployment requires much more work.  
**Supervisor Follow-up:** Why should we accept that boundary?  
**Student:** Responsible engineering means demonstrating what is implemented and clearly separating it from unapproved future claims.

**Supervisor:** Why do you have both frontend validation and server validation?  
**Student:** Frontend validation gives quick feedback, while server validation is the authority because browser input can be changed.  
**Supervisor Follow-up:** Which validation decides whether data is saved?  
**Student:** The trusted callable Function validation.

**Supervisor:** What does the Storage emulator contribute if Storage is deny-all?  
**Student:** It keeps the local Firebase configuration complete while the rules prove that no unused file-upload access is accidentally open.  
**Supervisor Follow-up:** Is Storage used for generated PDFs?  
**Student:** No. PDFs are not stored there.

**Supervisor:** Why does the project include an inactive account?  
**Student:** It lets us demonstrate that identity alone is not enough; protected access also requires an active claim.  
**Supervisor Follow-up:** Can the inactive user read directly from Firestore?  
**Student:** No. The rules require active staff claims for permitted synthetic reads.

## Repository Sources Reviewed

- `AGENTS.md`, `README.md`, root `package.json`, `frontend/package.json`, `functions/package.json`
- `firebase.json`, `firestore.rules`, `storage.rules`, `firestore.indexes.json`
- `frontend/src/` authentication, routing, pages, services, UI, and tests
- `functions/src/` authentication, users, patients, vital signs, alerts, simulations, dashboard, reports/PDF, and tests
- `scripts/`, including emulator integration, validation, and `scripts/demo-data/`
- `tests/rules/`
- `docs/ARCHITECTURE.md`, `SECURITY_MODEL.md`, `AUTHORIZATION_MATRIX.md`, `FIRESTORE_DATA_MODEL_DRAFT.md`
- `docs/LOCAL_DEVELOPMENT_GUIDE.md`, `REPORTS_GUIDE.md`, `REPORT_CATALOG.md`, `DEMO_DATA_GUIDE.md`, `DEMO_DATA_IMPLEMENTATION_REPORT.md`
- `docs/demo-data/DEMO_DATA_MANIFEST.md`, `DEMO_PRESENTATION_WALKTHROUGH.md`
- Phase reports 1–11, including `PHASE_09_REPORT.md`, `PHASE_10_REPORT.md`, `PHASE_11_REPORT.md`, and `PHASE_11_CORRECTIVE_REPORT.md`
- Git history reviewed with `git log --oneline`.
