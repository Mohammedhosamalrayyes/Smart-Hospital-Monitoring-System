# Demonstration Alert Rules

All rules are synthetic university-project defaults. They are not medical advice, diagnosis, or approved clinical decision-making. Any real-world use would require qualified professional validation.

Rule version: `DEMO_ALERT_RULES_V1`.

| Code                  | Measurement                    | Operator / threshold | Severity | Unit | Synthetic example |
| --------------------- | ------------------------------ | -------------------- | -------- | ---- | ----------------- |
| `LOW_OXYGEN`          | Oxygen saturation              | `< 90`               | Critical | %    | 88%               |
| `HIGH_TEMPERATURE`    | Temperature                    | `> 39`               | High     | C    | 39.5 C            |
| `HIGH_HEART_RATE`     | Heart rate                     | `> 120`              | High     | bpm  | 130 bpm           |
| `LOW_HEART_RATE`      | Heart rate                     | `< 50`               | Critical | bpm  | 45 bpm            |
| `HIGH_BLOOD_PRESSURE` | Systolic or diastolic pressure | `>= 180` or `>= 120` | Critical | mmHg | 185/80 mmHg       |
| `LOW_BLOOD_PRESSURE`  | Systolic or diastolic pressure | `< 90` or `< 60`     | High     | mmHg | 85/55 mmHg        |

The trusted Functions evaluator processes valid synthetic readings only. It may create multiple independent alerts for one reading. It never labels a reading healthy or offers treatment guidance.
