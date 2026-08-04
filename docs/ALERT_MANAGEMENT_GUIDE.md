# Alert Management Guide

## Scope

Phase 7 adds synthetic demonstration alert workflows only. There are no devices, notifications, simulations, diagnoses, treatments, or clinical claims.

## Architecture

`recordVitalSignsCallable` invokes the reusable pure evaluator after storing a valid synthetic reading. Alert IDs are deterministic: `${vitalSignReadingId}_${ruleCode}`. Reprocessing a reading therefore cannot create a second alert for the same rule. Alert classification is immutable; only trusted lifecycle Functions can acknowledge or resolve an alert.

## Lifecycle and Access

| Role                     | View | Acknowledge | Resolve |
| ------------------------ | ---- | ----------- | ------- |
| Active admin             | Yes  | Yes         | Yes     |
| Active doctor            | Yes  | Yes         | Yes     |
| Active nurse             | Yes  | Yes         | No      |
| Inactive/unauthenticated | No   | No          | No      |

Alerts begin as `new`, may become `acknowledged`, then `resolved`. Repeating acknowledgement or resolution is idempotent. Resolution notes are optional, length-limited safe text. Direct browser Firestore writes are denied.

## Disclaimer

Thresholds are demonstration defaults for synthetic data, not medical advice or a diagnosis, and require professional clinical validation before any real-world use.
