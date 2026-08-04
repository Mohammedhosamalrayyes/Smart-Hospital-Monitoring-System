# PDF Design Specification

Phase 10 uses PDFKit on the trusted Functions server with built-in Helvetica fonts. It does not use a browser renderer, headless browser, CDN, external font, or system executable.

## Page system

- Letter landscape pages support wide vital-sign and alert tables.
- A consistent navy and teal project theme provides high contrast.
- The header identifies the Smart Hospital Monitoring System, report title, generated timestamp, and synthetic-data status.
- The metadata block shows the report type, trusted caller role, selected range, patient number when applicable, and applied safe filters.
- Summary cards present bounded totals before table data.
- Table rows calculate their height, wrap bounded text, and move to a new page before clipping.
- Table headings repeat after every page break.
- Empty sections show an explicit no-data message.
- Every page contains a page number, project name, synthetic-only notice, and non-clinical disclaimer.

## Watermark and disclaimer

Every generated content page is overlaid with:

`SYNTHETIC DATA - NOT FOR CLINICAL USE`

Every PDF also states that it is a university project demonstration, contains synthetic data only, is not medical advice, and is not for real clinical decision-making.

## Filenames

Filenames are lowercase, hyphen-separated, at most 100 characters, and restricted to letters, numbers, and hyphens before `.pdf`. Patient filenames use only the synthetic patient number. Display names and raw path characters are excluded.

Examples:

- `patient-monitoring-syn-ab12cd34-2026-07-19.pdf`
- `vital-signs-syn-ab12cd34-2026-07-19.pdf`
- `alerts-report-2026-07-19.pdf`
- `operational-summary-2026-07-19.pdf`

## Transport and retention

The server returns the PDF as Base64 with MIME type, byte length, SHA-256 checksum, safe filename, report type, generated timestamp, and truncation status. The application does not persist the bytes or upload them to Firebase Storage.
