# Smart Clinical Command Center Design System

## Vision

Phase 11 establishes an original clinical SaaS visual language: bright work surfaces, a rich navy-blue command rail, calm information hierarchy, and explicit synthetic-data cues. The attached references informed the layered navigation, contextual headers, rounded workspaces, and controlled clinical accents; no branding, text, patient data, layouts, or assets were copied.

## Tokens

All frontend tokens are centralized in `frontend/src/index.css`.

| Category | System                                                                           |
| -------- | -------------------------------------------------------------------------------- |
| Primary  | Navy `#0d2852`, medical blue `#1368d6`, cyan `#18a7c9`                           |
| State    | Emerald `#138a69`, amber `#bd7300`, coral `#c64254`, restrained violet `#7456c8` |
| Surfaces | Cool-white global background, white panels, blue-gray secondary surfaces         |
| Type     | Local system stack: Inter fallback through Segoe UI; no remote fonts             |
| Radius   | 10 px controls, 16 px cards, 22 px panels, 28 px major headers                   |
| Depth    | Fine borders plus `--shadow-xs`, `--shadow-soft`, and `--shadow-lift`            |
| Focus    | 3 px cyan visible focus ring with 3 px offset                                    |
| Motion   | 160 ms fast, 240 ms base, 360 ms entry; `cubic-bezier(.2,.75,.2,1)`              |

## Corrective typography and icon standard

The corrective pass bundles **Inter** locally for body copy, fields, and tables,
and **Manrope** locally for navigation, headings, and numerical emphasis. The
application imports only the required weights; it does not request a remote font
or icon CDN. Font Awesome React components are the only application icon system.
They are imported per icon, include accessible names when controls have no text,
and replace improvised glyphs throughout the authenticated shell and login flow.

## Application Shell

- The desktop command rail has a branded identity, role-filtered links, active-route treatment, local synthetic-mode indicator, collapse control, titles, and collapsed tooltips.
- A responsive top bar provides route context, synthetic/local status, signed-in role, and logout.
- At tablet and mobile widths the rail becomes an Escape-dismissible drawer with a blocking scrim. Content never shifts under an opening drawer.
- Every authenticated page includes a skip link and semantic `aside`, `nav`, `header`, and `main` landmarks.

## Components and States

The system uses shared CSS foundations for primary/secondary actions, icon buttons, filters, tables, status cards, dialogs, notices, error summaries, data states, report cards, and responsive metric cards. Existing functional components remain intentionally close to their Phase 1–10 workflows; visual reuse occurs through the tokenized class system rather than a risky component rewrite.

Status and severity always use a text label plus color. Tables retain readable semantic markup, sticky headers where useful, hover feedback, visible action controls, and horizontal containment rather than page overflow.

## Dashboard and Charts

The dashboard combines a contextual hero, varied KPI cards, lightweight CSS sparkline accents, severity/source distribution bars, and a desktop context panel. Chart colors are blue/cyan for monitoring, emerald for healthy/complete, amber for caution, coral for critical, and violet for restricted analytical context. Labels and numeric values remain visible; bars are supplemental rather than the sole data representation.

## Motion and Reduced Motion

Motion conveys navigation, page hierarchy, dialog entry, hover elevation, and loading only. It uses transform and opacity rather than layout-changing animation. The `prefers-reduced-motion: reduce` media query removes decorative animation, transitions, shimmer, and smooth scrolling while preserving immediate functional feedback.

## Responsive Rules

- Desktop: persistent command rail, dashboard context column, spacious tables.
- Tablet: narrower rail and stacked dashboard context.
- Mobile: drawer navigation, one-column controls/cards, adaptive spacing, and full-width dialog actions.
- Tables are contained in scroll regions rather than causing viewport overflow; essential workflows retain visible labels and reachable buttons.

## Accessibility Rules

- Meet practical WCAG 2.1 AA goals through contrast-aware tokens, visible focus, semantic landmarks, descriptive controls, keyboard drawer dismissal, text status labels, and safe form labels.
- Synthetic/local and non-clinical notices are always text, not color-only.
- Dialog markup retains `role="dialog"`, modal semantics, labelled titles, and clear actions. Existing close controls remain keyboard reachable.
- UI does not make a clinical assessment, diagnosis, or treatment recommendation.
