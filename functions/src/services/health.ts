export type HealthCheck = {
  status: 'ok'
  service: 'smart-hospital-functions'
  environment: 'local'
  timestamp: string
  version: '1.0.0'
}

export function createHealthCheck(now: Date = new Date()): HealthCheck {
  return {
    status: 'ok',
    service: 'smart-hospital-functions',
    environment: 'local',
    timestamp: now.toISOString(),
    version: '1.0.0',
  }
}

export function isSafeHealthPayload(payload: Record<string, unknown>) {
  const forbiddenKeys = [
    'env',
    'environmentVariables',
    'secret',
    'secrets',
    'token',
    'credential',
    'credentials',
    'path',
    'user',
  ]

  return forbiddenKeys.every((key) => !(key in payload))
}
