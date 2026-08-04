import { resetDemoData } from './demo-data.mjs'

console.log(
  JSON.stringify({ action: 'reset', ...(await resetDemoData()) }, null, 2),
)
