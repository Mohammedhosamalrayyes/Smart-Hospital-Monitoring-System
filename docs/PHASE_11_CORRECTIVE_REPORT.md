# Phase 11 Corrective Report

## Executive Summary

This separate corrective pass resolves the presentation-quality findings from
the earlier Phase 11 screenshots without altering the approved secure
architecture. It introduces locally bundled Manrope and Inter typography,
tree-shaken Font Awesome icons, a role-aware dashboard refinement, accurate
service errors, accessible toast feedback, responsive browser review, and an
illustrated English Word manual. All reviewed content is synthetic and the
application remains non-clinical.

## Findings and corrections

| Finding                                                    | Corrective result                                                                                                                                 |
| ---------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| Heavy headings, generous empty space, and large navigation | Manrope hierarchy, compact top bar, 232 px command rail, restrained radii, and an 8 px spacing rhythm.                                            |
| Keyboard-like symbols and unclear actions                  | Font Awesome replaces shell, navigation, dashboard, login, report, refresh, and feedback glyphs. Icon-only controls have labels and titles.       |
| Generic or misleading data errors                          | `normalizeServiceError` distinguishes session, permission, unavailable, and feature-specific failures.                                            |
| Empty patient directory in local review                    | An empty `search` filter was incorrectly rejected server-side. It now safely normalizes to an empty query and has a regression test.              |
| Basic feedback                                             | `ToastProvider` has icon semantics, a polite live region, duplicate suppression, dismiss controls, non-error auto-dismiss, and hover/focus pause. |
| Weak dashboard density                                     | Compact role-aware header, semantic KPI cards, distribution panels, integrated status context, and admin-only user metrics.                       |

## Typography, icons, and application shell

- `@fontsource/manrope` supplies heading, KPI, and navigation weights locally.
- `@fontsource/inter` supplies body, controls, and tables locally.
- Font Awesome React imports are explicit; no CDN or global icon library is used.
- The navy rail uses a subtle selected-route accent, a labelled collapse button,
  keyboard-dismissible mobile drawer, compact local-mode status, and a labelled
  logout action.
- Motion is short and transform/opacity based; reduced-motion styles remain in
  effect.

## Page-by-page and state improvements

- **Dashboard:** compact range control and refresh action, semantic KPI icons,
  severity/source distributions, contextual system panel, and role separation.
- **Patients, vital signs, alerts, and simulation:** contextual service errors
  replace authentication wording for ordinary data failures.
- **Reports:** four icon-led catalog cards, role-aware filters, bounded preview,
  safe PDF download feedback, and a catalog-specific error rather than a
  premature filter error.
- **Loading/empty/error states:** existing safe states are retained and their
  error language is feature-specific. No stack trace or technical secret is
  displayed.

## Browser inspection

The local Emulator Suite and Vite server were opened. Synthetic Administrator,
Doctor, and Nurse accounts were seeded locally, then Playwright drove installed
local Chrome. The script checks for page errors and horizontal overflow before
capturing each final image.

| Screen                 | Viewport          | Result | Problems fixed                                      |
| ---------------------- | ----------------- | ------ | --------------------------------------------------- |
| Login                  | 1440x900, 390x844 | Pass   | Local typography and icon language verified.        |
| Admin dashboard        | 1440x900          | Pass   | Compact hero, semantic KPI cards, role metrics.     |
| Doctor dashboard       | 1440x900          | Pass   | No administrator user metrics.                      |
| Patients and details   | 1440x900, 390x844 | Pass   | Valid empty search, responsive directory/context.   |
| Vital signs and alerts | 1440x900, 390x844 | Pass   | Contained responsive controls and accurate states.  |
| Reports and preview    | 1440x900, 390x844 | Pass   | Catalog, operational preview, and bounded results.  |
| Mobile navigation      | 390x844           | Pass   | Drawer opens and closes by Escape without overflow. |
| Settings               | 1440x900          | Pass   | Shell alignment and status presentation.            |

## Screenshot and Word manual inventory

Final screenshots are in `docs/user-manual/screenshots/` (17 PNG files): login
desktop/mobile; admin and doctor dashboards; patient directory and detail;
vital signs; alerts; reports catalog and preview; settings; dashboard,
navigation, patients, vital signs, alerts, and reports on mobile.

`docs/Smart_Hospital_Monitoring_System_Complete_User_Manual.docx` contains a
cover page, updateable TOC field, header/footer with page number, 26 structured
sections, permission table, callouts, captions, and the final screenshots. It
was generated with `docx`, validated as a ZIP-based Word package, and opened in
Microsoft Word read-only. Microsoft Word reported **14 pages**, **17
screenshots**, and **2,937,627 bytes**.

## Verification and impact

The final checks passed: Prettier, ESLint (one non-blocking Fast Refresh export
warning), strict TypeScript, 24 frontend tests, 68 Functions tests, 19 focused
application-shell tests, production build, environment validation, the
corrective aggregate gate, and report-only npm audit. Font Awesome imports are
per-icon; Playwright remains a frontend development dependency and is not
bundled into the production client. The frontend build produced a 935.58 kB
(274.71 kB gzip) JavaScript entry and 58.92 kB (20.73 kB gzip) CSS entry; local
font files are emitted separately. Vite reported the existing large-chunk
warning for this all-in-one client entry.

## Security regression review

- No real patient data, credentials, real tracked `.env`, remote fonts, icon
  CDN, analytics, unsafe HTML, backend secret, role bypass, or tracking was
  introduced.
- Screenshots and manual use local synthetic accounts and contain no password.
- Firestore and Storage rules were not broadened; Storage remains deny-all.
- Doctor and Nurse dashboard responses omit administrator user metrics.
- PDF/Base64 remains transient download data and is not persisted to Firestore,
  audit logs, or browser storage.

`npm audit --omit=dev --audit-level=high` was run in report-only mode. It
reported 12 transitive vulnerabilities (3 high, 9 moderate), including
`fast-xml-parser`, React Router RSC-mode advisory scope, and older Google/Firebase
transitives. No forced or breaking audit fix was applied in this corrective pass.

## Known limitations

The review data is deliberately small and synthetic. Charts are lightweight CSS
summary visualizations rather than a charting-library dependency, and the local
Emulator Suite may show Firebase's non-blocking Java-version warning. Neither
condition affects the verified corrective workflows.
