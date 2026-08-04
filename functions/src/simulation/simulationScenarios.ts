import type { SimulationMode } from './simulationTypes.js'

export type GeneratedMeasurements = {
  heartRateBpm: number
  temperatureC: number
  oxygenSaturationPct: number
  systolicBloodPressureMmHg: number
  diastolicBloodPressureMmHg: number
}

function random(seed: number) {
  return ((seed * 1664525 + 1013904223) >>> 0) / 4294967296
}
function range(seed: number, min: number, max: number) {
  return Math.round((min + random(seed) * (max - min)) * 10) / 10
}
export function generateScenarioReading(
  mode: SimulationMode,
  seed: number,
  tick: number,
): GeneratedMeasurements {
  const value = seed + tick * 7919
  const base = {
    heartRateBpm: Math.round(range(value, 65, 90)),
    temperatureC: range(value + 1, 36.2, 37.4),
    oxygenSaturationPct: Math.round(range(value + 2, 95, 100)),
    systolicBloodPressureMmHg: Math.round(range(value + 3, 105, 130)),
    diastolicBloodPressureMmHg: Math.round(range(value + 4, 65, 85)),
  }
  if (mode === 'fever')
    return { ...base, temperatureC: range(value, 39.2, 40.5) }
  if (mode === 'low_oxygen')
    return { ...base, oxygenSaturationPct: Math.round(range(value, 84, 89)) }
  if (mode === 'tachycardia')
    return { ...base, heartRateBpm: Math.round(range(value, 121, 145)) }
  if (mode === 'bradycardia')
    return { ...base, heartRateBpm: Math.round(range(value, 35, 49)) }
  if (mode === 'hypertension')
    return {
      ...base,
      systolicBloodPressureMmHg: Math.round(range(value, 180, 210)),
      diastolicBloodPressureMmHg: Math.round(range(value + 1, 90, 115)),
    }
  if (mode === 'hypotension')
    return {
      ...base,
      systolicBloodPressureMmHg: Math.round(range(value, 70, 89)),
      diastolicBloodPressureMmHg: Math.round(range(value + 1, 40, 59)),
    }
  if (mode === 'mixed_critical')
    return {
      ...base,
      heartRateBpm: Math.round(range(value, 125, 145)),
      oxygenSaturationPct: Math.round(range(value + 1, 82, 89)),
      systolicBloodPressureMmHg: Math.round(range(value + 2, 180, 210)),
      diastolicBloodPressureMmHg: Math.round(range(value + 3, 90, 110)),
    }
  if (mode === 'random')
    return generateScenarioReading(
      (
        [
          'normal',
          'fever',
          'low_oxygen',
          'tachycardia',
          'bradycardia',
          'hypertension',
          'hypotension',
          'mixed_critical',
        ] as const
      )[Math.floor(random(value) * 8)]!,
      seed + 17,
      tick,
    )
  return base
}
