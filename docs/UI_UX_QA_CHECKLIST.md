# Phase 11 UI/UX QA Checklist

Use synthetic local emulator data only. Re-run this checklist whenever an interaction or responsive layout changes.

| Page                          | Desktop                             | Tablet                  | Mobile                       | Keyboard                           | Reduced Motion            | Result                                         |
| ----------------------------- | ----------------------------------- | ----------------------- | ---------------------------- | ---------------------------------- | ------------------------- | ---------------------------------------------- |
| Login                         | Split clinical identity and form    | Stacked transition      | Readable elevated form       | Labels, show/hide password, submit | No decorative transition  | Automated + manual review required             |
| Dashboard                     | KPI hierarchy and context panel     | Context stacks          | Cards stack without clipping | Refresh and range controls         | No shimmer/entry motion   | Automated role checks + manual review required |
| Users                         | Admin-only table/actions            | Filters adapt           | Table remains contained      | Dialog actions reachable           | Immediate dialog feedback | Automated regression + manual review required  |
| Patients                      | Directory and filters               | Balanced controls       | Actions reachable            | Links and dialogs labelled         | Immediate feedback        | Automated regression + manual review required  |
| Patient details               | Context header and vital links      | Header reflows          | Badge stacks safely          | Links reachable                    | Immediate feedback        | Manual review required                         |
| Vital signs                   | Latest metric hierarchy             | Controls stack          | Metrics are readable         | Record/void controls               | Immediate feedback        | Automated regression + manual review required  |
| Alerts                        | Severity/lifecycle badges           | Filters adapt           | Table contained              | Acknowledge/resolve usable         | No flashing               | Automated regression + manual review required  |
| Simulation                    | Scenario controls and running state | Status cards adapt      | Controls stack               | Start/stop usable                  | No running decoration     | Automated regression + manual review required  |
| Reports                       | Catalog, filters, preview           | Filter workspace stacks | Download controls reachable  | Explicit preview/download          | Immediate status feedback | Automated regression + manual review required  |
| Unauthorized / 404 / inactive | Safe premium panel                  | Same                    | Same                         | Return/sign-out actions            | N/A                       | Automated route review required                |

## Cross-screen checks

- [ ] No page-level horizontal scroll at 1440x900, 1280x720, 1024x768, 768x1024, 430x932, 390x844, and 360x800.
- [ ] Sidebar collapse, mobile drawer, scrim, and Escape dismissal work.
- [ ] Doctor and Nurse never receive Admin-only metrics or User navigation.
- [ ] Synthetic-data and non-clinical notices remain visible.
- [ ] Focus rings are visible and controls have usable touch targets.
- [ ] No remote fonts, stock images, analytics, unsafe HTML, or external navigation were introduced.

## Corrective feedback checks

- [ ] Toasts expose a polite live region, have a labelled dismissal control, do
      not duplicate equal messages, and pause their auto-dismiss timer while hovered
      or focused.
- [ ] Data-service failures use contextual wording (for example, “Unable to load
      patients”) rather than an authentication error unless the session is the issue.
- [ ] Font Awesome is used for visual icons; no keyboard glyph or emoji is used as
      an interface icon.
