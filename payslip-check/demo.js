import { checkPayslip } from './check.js'

const byId = id => document.getElementById(id)
const fields = {earnings: [], deductions: [], printed: []}
const buttons = document.querySelectorAll('[data-case]')
const format = new Intl.NumberFormat('en-IN', {maximumFractionDigits: 0})
let sequence = 0

function money(value, showPlus = false) {
  if (value === null) return 'Unknown'
  const [whole, fraction] = value.replace(/^-/, '').split('.')
  const sign = value.startsWith('-') ? '−' : showPlus && value !== '0.00' ? '+' : ''
  return sign + '₹' + format.format(BigInt(whole)) + '.' + fraction
}

function element(tag, text, className) {
  const node = document.createElement(tag)
  if (text) node.textContent = text
  if (className) node.className = className
  return node
}

function markCustom() {
  for (const button of buttons) button.setAttribute('aria-pressed', 'false')
}

function addField(section, title, value, options = {}) {
  const box = element('div')
  const row = element('div', '', 'row')
  const label = element('label', title)
  const container = element('div', '', 'amount')
  const input = element('input')
  const issue = element('div', '', 'issue')
  input.id = 'amount-' + (++sequence)
  input.inputMode = 'decimal'
  input.autocomplete = 'off'
  input.spellcheck = false
  input.value = value
  if (options.placeholder) input.placeholder = options.placeholder
  label.htmlFor = input.id
  issue.id = 'help-' + sequence
  input.setAttribute('aria-describedby', issue.id)
  container.append(input)
  row.append(label, container)
  const field = {input, issue, box, label}
  fields[section].push(field)
  input.addEventListener('input', () => { markCustom(); render() })

  if (section === 'printed') {
    row.append(element('span', '', 'spacer'))
  } else {
    const remove = element('button', '×', 'remove')
    remove.type = 'button'
    remove.setAttribute('aria-label', 'Remove ' + title)
    remove.addEventListener('click', () => {
      const items = fields[section]
      const position = items.indexOf(field)
      items.splice(position, 1)
      box.remove()
      markCustom()
      render()
      const next = items[position] || items[position - 1]
      if (next) next.input.focus()
      else document.querySelector('[data-add="' + section + '"]').focus()
    })
    row.append(remove)
  }
  box.append(row, issue)
  byId(section).append(box)
  return input
}

function comparison(title, check) {
  const group = element('div', '', 'group')
  group.append(element('h3', title))
  for (const [label, key] of [['Printed','printed'], ['Calculated','calculated'], ['Difference','difference']]) {
    const delta = key === 'difference'
    const line = element('div', '', delta ? 'detail delta' : 'detail')
    line.append(element('span', label), element('strong', money(check[key], delta)))
    group.append(line)
  }
  return group
}

function deductionSummary(calculated) {
  const group = element('div', '', 'group summary-only')
  group.append(element('h3', 'Total deductions'))
  const line = element('div', '', 'detail')
  line.append(element('span', 'Calculated'), element('strong', money(calculated)))
  const hint = element('p', 'Enter the printed deduction subtotal to check it.', 'group-note')
  group.append(line, hint)
  return group
}

function render() {
  const amounts = key => fields[key].map(item => item.input.value)
  const [gross, net, deductionTotal] = amounts('printed')
  const statement = {earnings: amounts('earnings'), deductions: amounts('deductions'), gross, net}
  // Keep blank optional deductionTotal omitted so it does not mark the statement incomplete.
  if (typeof deductionTotal === 'string' && deductionTotal.trim() !== '') {
    statement.deductionTotal = deductionTotal
  }
  const result = checkPayslip(statement)
  const {status, checks, calculatedDeductions, issues} = result
  const totalChecks = Object.keys(checks).length
  const mismatches = Object.values(checks).filter(check => check.status === 'mismatch').length
  const allLabel = totalChecks === 2 ? 'Both' : 'All ' + totalChecks
  const notes = {
    match: [allLabel + ' totals match', 'Compare the entries with the original to check that no rows are missing.'],
    mismatch: [mismatches === 1 ? 'One total differs' : (mismatches === 2 && totalChecks === 2 ? 'Both totals differ' : mismatches + ' totals differ'),
      'Check the highlighted differences against the original. Look for a missed row or a misread digit.'],
    invalid: ['Check the amounts', 'Use digits, valid comma grouping and up to two decimal places. Enter deductions as positive amounts.'],
    incomplete: ['Missing information', fields.earnings.length
      ? 'Fill the blank required entries before accepting the totals. A blank amount stays unknown.'
      : 'Add at least one earning before checking the statement.']
  }
  const refs = {gross: fields.printed[0], net: fields.printed[1], deductionTotal: fields.printed[2]}
  for (const key of ['earnings','deductions']) {
    fields[key].forEach((entry, index) => { refs[key + '[' + index + ']'] = entry })
    document.querySelector('[data-add="' + key + '"]').disabled = fields[key].length >= 1000
  }
  for (const [key, entry] of Object.entries(refs)) {
    const error = issues.find(item => item.field === key)
    const help = {
      missing: 'Enter an amount, or leave blank if unreadable.',
      negative_deduction: 'Enter zero or a positive amount. Deductions are subtracted automatically.',
      invalid_amount: 'Use a valid INR amount (up to 2 decimal places, e.g. 1,234.50).'
    }
    entry.issue.textContent = error ? help[error.code] : ''
    entry.issue.hidden = !error
    entry.input.setAttribute('aria-invalid', String(Boolean(error)))
  }
  byId('status').closest('.result').dataset.status = status
  byId('status').textContent = notes[status][0]
  byId('summary').textContent = notes[status][1]
  const cards = [comparison('Gross pay', checks.gross), comparison('Net pay', checks.net)]
  if (checks.deductionTotal) cards.push(comparison('Total deductions', checks.deductionTotal))
  else cards.push(deductionSummary(calculatedDeductions))
  byId('receipt').replaceChildren(...cards)
}

const counter = {earnings: 0, deductions: 0}
function loadExample(name) {
  for (const key of Object.keys(fields)) {
    fields[key] = []
    byId(key).replaceChildren()
  }
  counter.earnings = 3
  counter.deductions = 1
  addField('earnings', 'Basic pay', '42,600')
  addField('earnings', 'Dearness allowance', '22,578')
  addField('earnings', 'House rent allowance', name === 'missing' ? '' : '4,260')
  addField('deductions', 'Pension contribution', '6,518')
  addField('printed', 'Gross pay', name === 'discrepancy' ? '71,188' : '69,438')
  addField('printed', 'Net pay', name === 'discrepancy' ? '62,410' : '62,920')
  addField('printed', 'Total deductions (optional)', '', {placeholder: 'Optional'})
  for (const button of buttons) button.setAttribute('aria-pressed', String(button.dataset.case === name))
  render()
}

for (const button of buttons) button.addEventListener('click', () => loadExample(button.dataset.case))
for (const button of document.querySelectorAll('[data-add]')) {
  button.addEventListener('click', () => {
    const key = button.dataset.add
    const title = (key === 'earnings' ? 'Earning ' : 'Deduction ') + (++counter[key])
    const input = addField(key, title, '')
    markCustom()
    render()
    input.focus()
  })
}
loadExample('discrepancy')
