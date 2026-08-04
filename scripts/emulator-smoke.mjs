function assert(condition, message) {
  if (!condition) {
    throw new Error(message)
  }
}

async function fetchReachable(
  name,
  url,
  isReachable = (status) => status < 500,
) {
  const response = await fetch(url)
  assert(
    isReachable(response.status),
    `${name} returned HTTP ${response.status}.`,
  )

  return response
}

async function run() {
  const healthResponse = await fetch(
    'http://127.0.0.1:5001/demo-smart-hospital-gaza/us-central1/healthCheck',
  )
  assert(healthResponse.status === 200, 'healthCheck did not return HTTP 200.')

  const health = await healthResponse.json()
  assert(health.status === 'ok', 'healthCheck status mismatch.')
  assert(
    health.service === 'smart-hospital-functions',
    'healthCheck service mismatch.',
  )
  assert(health.environment === 'local', 'healthCheck environment mismatch.')
  assert(Boolean(health.timestamp), 'healthCheck timestamp missing.')
  assert(Boolean(health.version), 'healthCheck version missing.')

  await Promise.all([
    fetchReachable('Hosting login route', 'http://127.0.0.1:5000/login'),
    fetchReachable('Auth emulator', 'http://127.0.0.1:9099'),
    fetchReachable('Firestore emulator', 'http://127.0.0.1:8080'),
    fetchReachable(
      'Storage emulator',
      'http://127.0.0.1:9199',
      (status) => status < 600,
    ),
  ])

  console.log('Emulator smoke verified.')
}

run().catch((error) => {
  console.error(error instanceof Error ? error.message : String(error))
  process.exitCode = 1
})
