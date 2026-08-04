# Demonstration Simulation Scenarios

`DEMO_SIMULATION_SCENARIOS_V1` provides bounded synthetic values only. It is not medical advice, diagnosis, or real monitoring.

| Scenario                   | Demonstration behavior                       | Expected alert relationship   |
| -------------------------- | -------------------------------------------- | ----------------------------- |
| normal                     | Bounded baseline values                      | Normally none                 |
| fever                      | Elevated temperature                         | HIGH_TEMPERATURE              |
| low_oxygen                 | Reduced oxygen saturation                    | LOW_OXYGEN                    |
| tachycardia / bradycardia  | High / low heart rate                        | Existing heart-rate rules     |
| hypertension / hypotension | High / low pressure                          | Existing blood-pressure rules |
| mixed_critical             | Multiple bounded conditions                  | Multiple existing rules       |
| random                     | Deterministic selection of a controlled mode | Depends on selected mode      |
