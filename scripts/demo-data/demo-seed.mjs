import { seedDemoData, writeManifest } from './demo-data.mjs'

const result = await seedDemoData()
await writeManifest(result)
console.log(
  JSON.stringify(
    {
      action: 'seeded',
      anchor: result.anchor,
      users: result.users.map(({ email, role, active }) => ({
        email,
        role,
        active,
      })),
      readings: result.readings,
      alerts: result.alerts,
      counts: result.counts,
    },
    null,
    2,
  ),
)
