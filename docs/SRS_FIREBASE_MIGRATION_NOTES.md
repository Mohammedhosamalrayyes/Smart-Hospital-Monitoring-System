# SRS Firebase Migration Notes

The original project direction referenced a React + Express + MySQL architecture. Phase 1 establishes a Firebase-based architecture instead:

- React + Firebase Authentication
- Cloud Firestore
- Firebase Cloud Functions v2
- Firebase Hosting
- Firebase Local Emulator Suite

## NoSQL Collection Model

Firestore stores documents in collections instead of relational tables. Data modeling must use document IDs, references, denormalized summaries, and carefully planned indexes.

## Foreign-Key Enforcement

MySQL foreign keys are not available in Firestore. Relationship integrity must be handled through validation logic, Cloud Functions, security rules, and tests.

## Security Rules

Firestore Security Rules and Storage Rules become a major security boundary. Rules must be designed with the authentication and authorization model and should never be opened globally.

## Real-Time Subscriptions

Firestore supports real-time listeners that can improve dashboards and alert views. Future phases must account for unstable connectivity and clear sync status messaging.

## Emulator-Based Development

Local emulators allow development without a production Firebase project, real billing, or cloud resources. Phase 1 uses the demo project ID `demo-smart-hospital-gaza`.

Phase 2 preserves emulator-first development and adds placeholder aliases for future development and production Firebase projects. This keeps project connection separate from feature implementation and prevents accidental deployment to demo or placeholder projects.

## Required SRS and Diagram Updates

Future SRS revisions should update:

- Database diagrams from relational ERD to Firestore collection design
- Backend diagrams from Express API routes to Cloud Functions
- Authentication diagrams to Firebase Authentication
- Deployment diagrams to Firebase Hosting and Functions
- Local development diagrams to include emulators

## Phase 3 Authentication Notes

Phase 3 replaces application-managed role selection with Firebase Authentication custom claims. The SRS should describe Admin, Doctor, and Nurse authorization using claims, inactive account handling, and emulator-only demo accounts for local development.
