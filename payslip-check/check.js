/**
 * Check one INR statement against all listed line items.
 * No I/O, no implicit rounding. All public amounts are decimal strings.
 */

// Validate the grouping before removing commas. Accept 1,23,456 and 123,456.
const amountPattern = /^([+-]?)(?:₹|INR)?[ \u00a0]*(\d+|[1-9]\d{0,2}(?:,\d{3})+|[1-9]\d?(?:,\d{2})+,\d{3})(?:\.(\d{1,2}))?$/u

function toPaise(value, field, issues) {
  if (value == null || (typeof value === 'string' && value.trim() === '')) {
    issues.push({field, code: 'missing'})
    return null
  }
  const parts = typeof value === 'string' && value.length <= 64
    ? amountPattern.exec(value.trim()) : null
  if (!parts) {
    issues.push({field, code: 'invalid_amount'})
    return null
  }
  const [, sign, whole, fraction = ''] = parts
  const magnitude = BigInt(whole.replaceAll(',', '') + fraction.padEnd(2, '0'))
  return sign === '-' ? -magnitude : magnitude
}

function sumLines(lines, field, issues) {
  if (lines == null || (field === 'earnings' && Array.isArray(lines) && !lines.length)) {
    issues.push({field, code: 'missing'})
    return null
  }
  if (!Array.isArray(lines) || lines.length > 1000) {
    issues.push({field, code: 'invalid_list'})
    return null
  }
  let total = 0n
  // Unlike map/reduce, visiting by index catches holes in sparse arrays.
  for (let i = 0; i < lines.length; i++) {
    const value = toPaise(lines[i], field + '[' + i + ']', issues)
    if (field === 'deductions' && value !== null && value < 0n) {
      issues.push({field: field + '[' + i + ']', code: 'negative_deduction'})
      total = null
    } else {
      total = total === null || value === null ? null : total + value
    }
  }
  return total
}

function decimal(paise) {
  if (paise === null) return null
  const digits = (paise < 0n ? -paise : paise).toString().padStart(3, '0')
  return (paise < 0n ? '-' : '') + digits.slice(0, -2) + '.' + digits.slice(-2)
}

function compare(calculated, printed) {
  const difference = calculated === null || printed === null ? null : printed - calculated
  return {
    calculated: decimal(calculated),
    printed: decimal(printed),
    difference: decimal(difference),
    status: difference === null ? 'unknown' : difference === 0n ? 'match' : 'mismatch'
  }
}

/**
 * @param {{earnings: (string|null)[], deductions: (string|null)[],
 *          gross: string|null, net: string|null, deductionTotal?: string|null}} statement
 * @returns A JSON-safe report. Only status === 'match' passes every check.
 */
export function checkPayslip(statement) {
  const issues = []
  const isObject = statement !== null && typeof statement === 'object' && !Array.isArray(statement)
  const input = isObject ? statement : {}
  if (!isObject) issues.push({field: 'statement', code: 'invalid_statement'})
  const allowed = ['earnings', 'deductions', 'gross', 'net', 'deductionTotal']
  if (Object.keys(input).some(key => !allowed.includes(key))) {
    issues.push({field: 'statement', code: 'unexpected_field'})
  }

  const gross = sumLines(input.earnings, 'earnings', issues)
  const deductions = sumLines(input.deductions, 'deductions', issues)
  // Never use printed gross to calculate net. Two misread totals could agree.
  const net = gross === null || deductions === null ? null : gross - deductions
  const checks = {
    gross: compare(gross, toPaise(input.gross, 'gross', issues)),
    net: compare(net, toPaise(input.net, 'net', issues))
  }
  if (Object.hasOwn(input, 'deductionTotal')) {
    checks.deductionTotal = compare(deductions, toPaise(input.deductionTotal, 'deductionTotal', issues))
  }

  let status = 'match'
  if (issues.some(item => item.code !== 'missing')) status = 'invalid'
  else if (issues.length) status = 'incomplete'
  else if (Object.values(checks).some(check => check.status === 'mismatch')) status = 'mismatch'

  return {status, checks, calculatedDeductions: decimal(deductions), issues}
}
