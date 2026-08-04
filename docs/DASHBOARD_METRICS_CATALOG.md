# Dashboard Metrics Catalog

| Metric                   | Source               | Roles            | Range behavior           |
| ------------------------ | -------------------- | ---------------- | ------------------------ |
| Active/archived patients | `patients`           | All active staff | Current bounded summary  |
| Alert status/severity    | `alerts`             | All active staff | Current bounded summary  |
| Reading source/count     | `vitalSigns`         | All active staff | 24h, 7d, or 30d          |
| Simulation status        | `simulationSessions` | All active staff | Current bounded summary  |
| User role counts         | `users`              | Admin only       | Omitted for Doctor/Nurse |
