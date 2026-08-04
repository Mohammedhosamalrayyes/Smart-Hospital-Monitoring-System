# Vital Signs Guide

## Scope

Phase 6 supports manually recorded, synthetic vital-sign readings in the local Emulator Suite. It is a university-project demonstration and provides no diagnosis, treatment advice, alert generation, device integration, or simulation.

## Workflow

Active administrators and nurses record a reading through `recordVitalSignsCallable`. The server validates the active synthetic patient, measurements, optional safe note, caller role, and supported fields. It creates an immutable `vitalSigns/{id}` record and updates `patientVitalSummaries/{patientId}` with the latest valid reading.

Active administrators, doctors, and nurses can retrieve the latest summary and patient-scoped history. The browser cannot write readings or summaries directly. Only an administrator can void an incorrect reading. Voiding preserves the reading, records safe metadata, and recalculates the summary from the newest remaining valid reading or clears it when none remains.

## Demonstration Limits

Technical validation ranges are broad input-safety bounds only: heart rate 20-220 bpm, temperature 30-45 C, oxygen saturation 0-100%, systolic pressure 40-260 mmHg, and diastolic pressure 20-180 mmHg. Systolic pressure must exceed diastolic pressure. These limits are not clinical guidance.

## Consistency Model

The trusted callable writes the immutable reading before updating the denormalized latest-summary document. A void operation recalculates the summary from trusted stored readings. The summary is a display optimization; immutable reading history remains authoritative.

## Access Matrix

| Role                        | Read latest/history | Record manual reading | Void reading |
| --------------------------- | ------------------- | --------------------- | ------------ |
| Active admin                | Yes                 | Yes                   | Yes          |
| Active nurse                | Yes                 | Yes                   | No           |
| Active doctor               | Yes                 | No                    | No           |
| Inactive or unauthenticated | No                  | No                    | No           |
