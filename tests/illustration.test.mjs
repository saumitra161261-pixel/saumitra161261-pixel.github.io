import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { checkPayslip } from '../payslip-check/check.js'

test('the homepage sample is complete and its printed totals agree with the items', () => {
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8')
  const rows = [...html.matchAll(/<div class="field">\s*<b>([^<]+)<\/b>\s*<span>([^<]+)<\/span>/g)]
  const data = Object.fromEntries(rows.map(([, label, amount]) => [label, amount]))
  assert.equal(rows.length, 6)
  assert.deepEqual(Object.keys(data).sort(), ['BASIC PAY','DA','GROSS','HRA','NET PAY','NPS'])
  const report = checkPayslip({
    earnings: [data['BASIC PAY'],data.DA,data.HRA],
    deductions: [data.NPS],
    gross: data.GROSS,
    net: data['NET PAY']
  })
  assert.equal(report.status, 'match', JSON.stringify(report))
})
