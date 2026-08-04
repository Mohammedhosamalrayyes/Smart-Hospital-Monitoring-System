import type { AlertCandidate, VitalAlertInput } from './alertTypes.js'

function candidate(
  ruleCode: AlertCandidate['ruleCode'],
  severity: AlertCandidate['severity'],
  title: string,
  triggeringMeasurement: string,
  thresholdOperator: AlertCandidate['thresholdOperator'],
  thresholdValue: number,
  observedValue: number,
  unit: string,
): AlertCandidate {
  return {
    ruleCode,
    severity,
    title,
    safeMessage: `Synthetic demonstration threshold matched for ${title.toLowerCase()}.`,
    triggeringMeasurement,
    thresholdOperator,
    thresholdValue,
    observedValue,
    unit,
  }
}

export function evaluateVitalSigns(reading: VitalAlertInput): AlertCandidate[] {
  if (!reading.isSynthetic || reading.readingStatus !== 'valid') return []

  const alerts: AlertCandidate[] = []
  if (reading.oxygenSaturationPct < 90)
    alerts.push(
      candidate(
        'LOW_OXYGEN',
        'critical',
        'Low oxygen saturation',
        'oxygenSaturationPct',
        '<',
        90,
        reading.oxygenSaturationPct,
        '%',
      ),
    )
  if (reading.temperatureC > 39)
    alerts.push(
      candidate(
        'HIGH_TEMPERATURE',
        'high',
        'High temperature',
        'temperatureC',
        '>',
        39,
        reading.temperatureC,
        'C',
      ),
    )
  if (reading.heartRateBpm > 120)
    alerts.push(
      candidate(
        'HIGH_HEART_RATE',
        'high',
        'High heart rate',
        'heartRateBpm',
        '>',
        120,
        reading.heartRateBpm,
        'bpm',
      ),
    )
  if (reading.heartRateBpm < 50)
    alerts.push(
      candidate(
        'LOW_HEART_RATE',
        'critical',
        'Low heart rate',
        'heartRateBpm',
        '<',
        50,
        reading.heartRateBpm,
        'bpm',
      ),
    )
  if (
    reading.systolicBloodPressureMmHg >= 180 ||
    reading.diastolicBloodPressureMmHg >= 120
  )
    alerts.push(
      candidate(
        'HIGH_BLOOD_PRESSURE',
        'critical',
        'High blood pressure',
        reading.systolicBloodPressureMmHg >= 180
          ? 'systolicBloodPressureMmHg'
          : 'diastolicBloodPressureMmHg',
        '>=',
        reading.systolicBloodPressureMmHg >= 180 ? 180 : 120,
        reading.systolicBloodPressureMmHg >= 180
          ? reading.systolicBloodPressureMmHg
          : reading.diastolicBloodPressureMmHg,
        'mmHg',
      ),
    )
  if (
    reading.systolicBloodPressureMmHg < 90 ||
    reading.diastolicBloodPressureMmHg < 60
  )
    alerts.push(
      candidate(
        'LOW_BLOOD_PRESSURE',
        'high',
        'Low blood pressure',
        reading.systolicBloodPressureMmHg < 90
          ? 'systolicBloodPressureMmHg'
          : 'diastolicBloodPressureMmHg',
        '<',
        reading.systolicBloodPressureMmHg < 90 ? 90 : 60,
        reading.systolicBloodPressureMmHg < 90
          ? reading.systolicBloodPressureMmHg
          : reading.diastolicBloodPressureMmHg,
        'mmHg',
      ),
    )
  return alerts
}
