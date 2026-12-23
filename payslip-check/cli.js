#!/usr/bin/env node
import { checkPayslip } from './check.js'

async function run() {
  const chunks = []
  let bytes = 0
  for await (const chunk of process.stdin) {
    bytes += chunk.length
    if (bytes > 1024 * 1024) throw new Error('Oversized input')
    chunks.push(chunk)
  }
  const input = JSON.parse(Buffer.concat(chunks).toString('utf8'))
  const report = checkPayslip(input)
  process.stdout.write(JSON.stringify(report, null, 2) + '\n')
  return {match: 0, mismatch: 1, invalid: 2, incomplete: 2}[report.status]
}

try {
  process.exitCode = await run()
} catch {
  // Parser errors can include raw input. Keep records out of stderr.
  console.error('Expected one JSON statement on stdin, at most 1 MiB.')
  process.exitCode = 2
}
