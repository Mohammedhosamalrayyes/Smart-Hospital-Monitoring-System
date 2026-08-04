# 10–15 Minute Presentation Walkthrough

All content shown in this flow is fictional, synthetic, and non-clinical. Start
only after `npm.cmd run demo:prepare` succeeds.

1. **Administrator login (1 minute).** Sign in as `admin.demo@smart-hospital.local`.
   Point out the local-emulator and synthetic-data framing.
2. **Dashboard KPIs and charts (1 minute).** Show non-zero 24-hour, 7-day, and
   30-day operational context, recent activity, active alerts, and Admin-only user
   metrics.
3. **User management (45 seconds).** Open Users to show the backup Administrator,
   active clinical roles, and the intentionally inactive accounts.
4. **Patient directory (45 seconds).** Open Patients; search `SYN-000101` and use
   ward/status filters to show meaningful pagination and varied active states.
5. **Stable patient (45 seconds).** Open **Synthetic Alden Rivera**
   (`SYN-000101`, `demo-patient-101`) for a calm trend and current summary.
6. **Active-alert patient (1 minute).** Open **Synthetic Caleb North**
   (`SYN-000113`, `demo-patient-113`) to show the clear fictional active-alert
   history and source-linked alerts.
7. **Vital trends (45 seconds).** From that patient, open Vital Signs and switch
   time ranges. Explain that measurements are demonstration values, not diagnosis.
8. **Alert lifecycle (1 minute).** Open Alert Center, filter New/Acknowledged/
   Resolved, and acknowledge or resolve one tagged demo alert using a safe
   non-clinical note. The prepared baseline includes all three lifecycle states.
9. **Synthetic simulation (1 minute).** Open Simulation and run one supported local
   scenario for the active-alert patient. Emphasize that it is controlled synthetic
   data, then refresh the dashboard activity.
10. **Reports and PDF (1 minute).** Open Reports, preview Operational Monitoring
    Summary, then generate/download its PDF. Show its synthetic watermark,
    non-clinical disclaimer, bounded rows, and sanitized filename.
11. **Doctor role (1 minute).** Sign out and sign in as
    `doctor.demo@smart-hospital.local`. Show the same clinical monitoring context
    without Admin-only user metrics.
12. **Nurse role and mobile view (1 minute).** Sign in as
    `nurse.demo@smart-hospital.local`, demonstrate the monitoring workflow, then
    narrow to a 390 px viewport to show the responsive command surface.
13. **Close with safety (30 seconds).** State that all records, names, accounts,
    and values are synthetic, local-emulator-only, and no production system or real
    patient data is connected.

If an interactive action changes the view unexpectedly, rerun `npm.cmd run
demo:prepare` to restore the deterministic baseline before continuing.
