import { verifyDemoData } from './demo-data.mjs'

console.log(
  JSON.stringify({ action: 'verified', ...(await verifyDemoData()) }, null, 2),
)
