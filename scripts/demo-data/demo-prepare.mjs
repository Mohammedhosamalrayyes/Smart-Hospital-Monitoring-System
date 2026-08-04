import { prepareDemoData } from './demo-data.mjs'
import { presentationAccounts } from './demo-data-config.mjs'

const result = await prepareDemoData()
console.log(
  JSON.stringify(
    {
      action: 'prepared',
      anchor: result.anchor,
      readings: result.readings,
      alerts: result.alerts,
      counts: result.counts,
      verified: result.verified,
      localUrls: {
        frontend: 'http://localhost:5173',
        emulatorUi: 'http://localhost:4000',
      },
    },
    null,
    2,
  ),
)
console.log('Local presentation accounts:')
for (const [role, account] of Object.entries(presentationAccounts)) {
  console.log(`${role}: ${account.email}`)
}
