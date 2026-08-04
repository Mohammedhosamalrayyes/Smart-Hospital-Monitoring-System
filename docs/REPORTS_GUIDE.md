# Reports Guide

Phase 10 provides four synthetic-only reports through authenticated callable Functions. Active Admin, Doctor, and Nurse accounts can preview and generate every report. The server derives the role from Firebase Auth custom claims, validates every filter, queries Firestore independently for preview and PDF generation, and never accepts client-supplied report content.

## Local use

1. Start the local Firebase emulators with `npm.cmd run emulators`.
2. Start the frontend with `npm.cmd run dev:frontend`.
3. Sign in with a synthetic emulator account and open `/reports`.
4. Select a report, set the visible filters, and choose **Preview report**.
5. Choose **Generate PDF** only when a download is needed.

The browser decodes the returned Base64 into a temporary `Blob`, starts the download, and immediately revokes the object URL. PDF content is never written to local storage, Firestore, Firebase Storage, or an audit log.

## Safety boundaries

- Reports are for a university project demonstration only.
- All data must be synthetic and non-clinical.
- Reports are not medical advice and are not for real clinical decision-making.
- Predefined ranges are limited to 24 hours, 7 days, or 30 days.
- Vital and alert history outputs are limited to 300 rows.
- Patient summaries are limited to 50 readings, 50 alerts, and 20 simulation sessions.
- Truncated previews and PDFs state the applied limit.
- Filenames use synthetic patient numbers, never display names.
- Storage remains deny-all and no generated PDF is retained by the application.

## Verification

Use `npm.cmd run test:reports` for the local report integration and `npm.cmd run smoke:reports` for the Phase 10 smoke path. Emulator suites must run sequentially.
