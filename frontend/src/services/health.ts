import { firebaseProjectId, functionsRegion } from '../config/firebase'

export type HealthCheckResponse = {
  status: 'ok'
  service: string
  environment: string
  timestamp: string
  version: string
}

export function getHealthCheckUrl() {
  return `http://127.0.0.1:5001/${firebaseProjectId}/${functionsRegion}/healthCheck`
}

export async function fetchHealthCheck(): Promise<HealthCheckResponse> {
  const response = await fetch(getHealthCheckUrl())

  if (!response.ok) {
    throw new Error(`Health check failed with HTTP ${response.status}`)
  }

  return (await response.json()) as HealthCheckResponse
}
