# UI/UX Corrective Review

## Evidence-led findings

The earlier Phase 11 screenshots showed oversized/heavy typography, symbol-like navigation icons, over-emphasized active navigation, disconnected dashboard context, repetitive surfaces, generic feedback blocks, and misleading service failures presented as login errors.

## Corrective decisions

- Local Manrope is used for headings and compact KPI hierarchy; local Inter is used for body, controls, tables, and supporting text.
- Font Awesome replaces all sidebar and key report/action symbols with tree-shaken SVG imports.
- The command rail is narrower with subdued active treatment, compact header identity, professional tooltips, and clear logout semantics.
- Shared notification presentation adds accessible, dismissible, de-duplicated toasts; report PDF download receives success/error feedback.
- Service-error mapping distinguishes expired sessions, permissions, unavailable local services, missing records, and loading failures from sign-in errors.
- Dashboard spacing, heading scale, card density, radius, border weight, and context integration are reduced and balanced.
- Playwright captures real synthetic browser screenshots at desktop and mobile sizes using local Chrome.

## Remaining manual review

Review the captured screenshots in `docs/user-manual/screenshots/` in Microsoft Word or an image viewer after future visual changes. Never capture real credentials or patient data.
