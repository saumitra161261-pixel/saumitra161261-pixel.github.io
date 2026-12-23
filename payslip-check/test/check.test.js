import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { checkPayslip } from '../check.js'

const example = name => JSON.parse(readFileSync(new URL('../examples/' + name + '.json', import.meta.url)))
const balanced = example('balanced')
const check = patch => checkPayslip({...balanced, ...patch})
const single = amount => checkPayslip({earnings: [amount], deductions: [], gross: amount, net: amount})

test('the balanced illustration matches on both totals', () => {
  const result = check({})
  assert.equal(result.status, 'match')
  assert.equal(result.checks.gross.calculated, '69438.00')
  assert.equal(result.checks.net.calculated, '62920.00')
  assert.equal(result.calculatedDeductions, '6518.00')
  assert.deepEqual(result.issues, [])
})

test('the original illustration exposes two signed differences', () => {
  const result = checkPayslip(example('discrepancy'))
  assert.equal(result.status, 'mismatch')
  assert.equal(result.checks.gross.difference, '1750.00')
  assert.equal(result.checks.net.difference, '-510.00')
})

test('two wrong printed totals cannot validate each other', () => {
  const result = check({gross:'69439', net:'62921'})
  assert.equal(result.checks.gross.status, 'mismatch')
  assert.equal(result.checks.net.status, 'mismatch')
})

test('exact across fractions and a one-paisa mismatch', () => {
  const result = check({earnings:['0.10','0.2'], deductions:['0.01'], gross:'0.30', net:'0.28'})
  assert.equal(result.checks.gross.status, 'match')
  assert.equal(result.checks.net.difference, '-0.01')
  assert.equal(result.status, 'mismatch')
})

test('a value beyond floating-point safe precision is preserved', () => {
  const amount = '9007199254740993.37'
  const result = single(amount)
  assert.equal(result.status, 'match')
  assert.equal(result.checks.gross.calculated, amount)
  assert.deepEqual(JSON.parse(JSON.stringify(result)), result)
})

test('grouping, currency prefixes, decimal padding and outer spaces', () => {
  for (const text of ['  1234567.80 ', '₹12,34,567.8', 'INR 1,234,567.80', '+₹ 12,34,567.80', '₹\u00a01234567.8']) {
    const result = single(text)
    assert.equal(result.status, 'match')
    assert.equal(result.checks.net.calculated, '1234567.80')
  }
})

test('reject ambiguous punctuation, wrong currencies, excessive precision and coercion', () => {
  for (const text of ['10,00', '1,200,00', '001,000', '12,345,67,890', '1.234', '.5', '1.', '1 234',
    '1e7', '15%', '€12', '₹-2', '12x', '12\n34', '0'.repeat(65), false, NaN, 100, [], {}]) {
    const result = check({gross: text})
    assert.equal(result.status, 'invalid')
    assert.equal(result.checks.gross.difference, null)
    assert.deepEqual(result.issues, [{field:'gross', code:'invalid_amount'}])
  }
})

test('signed adjustments and negative net are unambiguous', () => {
  const result = check({earnings:['2.00','-₹1.99'], deductions:['2.50'], gross:'0.01', net:'-2.49'})
  assert.equal(result.status, 'match')
  assert.equal(single('-0').checks.net.calculated, '0.00')
})

test('negative deductions cannot accidentally increase pay', () => {
  const result = check({deductions:['-6518']})
  assert.equal(result.status, 'invalid')
  assert.equal(result.calculatedDeductions, null)
  assert.equal(result.checks.gross.status, 'match')
  assert.equal(result.checks.net.status, 'unknown')
  assert.deepEqual(result.issues, [{field:'deductions[0]', code:'negative_deduction'}])
})

test('a missing earning suppresses both derived totals', () => {
  const result = checkPayslip(example('missing'))
  assert.equal(result.status, 'incomplete')
  assert.equal(result.checks.gross.calculated, null)
  assert.equal(result.checks.net.calculated, null)
  assert.deepEqual(result.issues, [{field:'earnings[2]', code:'missing'}])
})

test('missing deduction details preserve independent checks', () => {
  for (const deductions of [undefined, null, [' '], [null], [,'20']]) {
    const result = check({deductions})
    assert.equal(result.status, 'incomplete')
    assert.equal(result.checks.gross.status, 'match')
    assert.equal(result.checks.net.difference, null)
  }
})

test('an explicit empty deductions list means zero', () => {
  assert.equal(check({deductions:[], net:'69438'}).status, 'match')
  assert.equal(check({earnings:[]}).status, 'incomplete')
  assert.equal(single('0').status, 'match')
})

test('a missing printed amount leaves calculated totals visible', () => {
  const result = check({gross:null, net:'1'})
  assert.equal(result.status, 'incomplete')
  assert.equal(result.checks.gross.calculated, '69438.00')
  assert.equal(result.checks.net.status, 'mismatch')
})

test('printed deduction subtotal is optional but checked if present', () => {
  assert.equal(check({deductionTotal:'6518'}).status, 'match')
  assert.equal(check({deductionTotal:'6518.01'}).status, 'mismatch')
  assert.equal(check({deductionTotal:''}).status, 'incomplete')
  assert.equal(check({deductions:[null], deductionTotal:'1'}).checks.deductionTotal.status, 'unknown')
})

test('invalid inputs, lists and unexpected keys fail closed', () => {
  for (const item of [null, [], false, 27, 'text']) assert.equal(checkPayslip(item).status, 'invalid')
  for (const item of [{earnings:'invalid'}, {deductions:{}}, {earnings:Array(1001).fill('1')}, {deductionTotals:'6518'}]) {
    assert.equal(check(item).status, 'invalid')
  }
  assert.equal(check({gross:null, net:'no'}).status, 'invalid')
  assert.equal(checkPayslip({}).status, 'incomplete')
})

test('diagnostics exclude unexpected keys and raw invalid input', () => {
  const result = check({secretName:'secretValue', earnings:['secretText']})
  assert.doesNotMatch(JSON.stringify(result), /secret/)
})

test('does not mutate inputs', () => {
  const frozen = Object.freeze({...balanced, earnings:Object.freeze([...balanced.earnings])})
  assert.equal(checkPayslip(frozen).status, 'match')
  assert.deepEqual(frozen, balanced)
})

test('1,000 reproducible cases match an independent integer reference', () => {
  const asText = value => (value / 100).toFixed(2)
  for (let i = 0; i < 1000; i++) {
    const a = (i * 2017) % 876543
    const b = (i * 3001) % 99991
    const d = (i * 1337) % 100003
    const input = {
      earnings:[asText(a), asText(b)], deductions:[asText(d)],
      gross:asText(a+b), net:asText(a+b-d)
    }
    assert.equal(checkPayslip(input).status, 'match')
    assert.equal(checkPayslip({...input, net:asText(a+b-d+1)}).checks.net.difference, '0.01')
  }
})
