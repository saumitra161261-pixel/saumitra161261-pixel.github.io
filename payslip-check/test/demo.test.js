import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import vm from 'node:vm'

function createElement(tag) {
  const listeners = new Map()
  const attrs = new Map()
  const children = []
  return {
    tagName: tag.toUpperCase(),
    id: '',
    className: '',
    textContent: '',
    value: '',
    placeholder: '',
    type: '',
    inputMode: '',
    autocomplete: '',
    spellcheck: true,
    disabled: false,
    hidden: false,
    htmlFor: '',
    dataset: {},
    children,
    setAttribute(name, value) { attrs.set(name, String(value)) },
    getAttribute(name) { return attrs.get(name) ?? null },
    addEventListener(event, handler) {
      if (!listeners.has(event)) listeners.set(event, [])
      listeners.get(event).push(handler)
    },
    dispatch(event) {
      for (const handler of listeners.get(event) ?? []) handler()
    },
    append(...nodes) { children.push(...nodes) },
    replaceChildren(...nodes) { children.splice(0, children.length, ...nodes) },
    remove() {
      if (this._parent) {
        const i = this._parent.children.indexOf(this)
        if (i >= 0) this._parent.children.splice(i, 1)
      }
    },
    focus() {},
    closest(selector) {
      if (selector === '.result') return this._result ?? null
      return null
    }
  }
}

function mountDemo() {
  const ids = new Map()
  const ensure = id => {
    if (!ids.has(id)) {
      const el = createElement('div')
      el.id = id
      ids.set(id, el)
    }
    return ids.get(id)
  }
  const resultEl = ensure('result')
  const statusEl = ensure('status')
  statusEl._result = resultEl
  for (const id of ['earnings', 'deductions', 'printed', 'summary', 'receipt']) ensure(id)

  const caseButtons = ['discrepancy', 'balanced', 'missing'].map(name => {
    const btn = createElement('button')
    btn.dataset.case = name
    return btn
  })
  const addButtons = ['earnings', 'deductions'].map(name => {
    const btn = createElement('button')
    btn.dataset.add = name
    return btn
  })

  const document = {
    getElementById: id => ids.get(id) ?? null,
    createElement,
    querySelectorAll(selector) {
      if (selector === '[data-case]') return caseButtons
      if (selector === '[data-add]') return addButtons
      return []
    },
    querySelector(selector) {
      const match = /^\[data-add="([^"]+)"\]$/.exec(selector)
      return match ? addButtons.find(btn => btn.dataset.add === match[1]) ?? null : null
    }
  }

  const read = name => readFileSync(new URL('../' + name, import.meta.url), 'utf8').replaceAll('\r\n', '\n')
  const moduleImport = "import { checkPayslip } from './check.js'"
  const core = read('check.js').replace('export function checkPayslip', 'function checkPayslip')
  const demo = read('demo.js')
  assert.ok(demo.startsWith(moduleImport), 'demo.js must begin with checkPayslip import for build-offline.js')

  const code = core + '\n' + demo.slice(moduleImport.length)
  vm.runInNewContext(code, { document, Intl, BigInt, Object, Array, Boolean, String })

  const inputsOf = section => ids.get(section).children.map(box => box.children[0].children[1].children[0])
  const issuesOf = section => ids.get(section).children.map(box => box.children[1])
  const textTree = node => [node.textContent, ...node.children.map(textTree)].filter(Boolean).join(' ')
  return {
    ids,
    resultEl,
    statusEl,
    summaryEl: ids.get('summary'),
    receiptEl: ids.get('receipt'),
    clickCase: name => caseButtons.find(btn => btn.dataset.case === name).dispatch('click'),
    inputsOf,
    issuesOf,
    setValue(input, value) {
      input.value = value
      input.dispatch('input')
    },
    receiptText: () => textTree(ids.get('receipt'))
  }
}

test('browser demo loads discrepancy with blank optional deduction subtotal omitted', () => {
  const app = mountDemo()
  assert.equal(app.resultEl.dataset.status, 'mismatch')
  assert.equal(app.statusEl.textContent, 'Both totals differ')
  const printed = app.inputsOf('printed')
  assert.equal(printed.length, 3)
  assert.equal(printed[2].value, '')
  assert.equal(printed[2].placeholder, 'Optional')
  assert.match(app.receiptText(), /Total deductions.*Calculated.*₹6,518\.00/)
  assert.match(app.receiptText(), /Enter the printed deduction subtotal to check it\./)
})

test('browser demo checks optional printed deduction subtotal and updates headings dynamically', () => {
  const app = mountDemo()
  app.clickCase('balanced')
  assert.equal(app.resultEl.dataset.status, 'match')
  assert.equal(app.statusEl.textContent, 'Both totals match')

  const deductionTotal = app.inputsOf('printed')[2]
  app.setValue(deductionTotal, '6,518')
  assert.equal(app.resultEl.dataset.status, 'match')
  assert.equal(app.statusEl.textContent, 'All 3 totals match')
  assert.match(app.receiptText(), /Total deductions Printed ₹6,518\.00 Calculated ₹6,518\.00 Difference ₹0\.00/)

  app.setValue(deductionTotal, '6,518.01')
  assert.equal(app.resultEl.dataset.status, 'mismatch')
  assert.equal(app.statusEl.textContent, 'One total differs')
  assert.match(app.receiptText(), /Difference \+₹0\.01/)

  app.clickCase('discrepancy')
  const discDeductionTotal = app.inputsOf('printed')[2]
  app.setValue(discDeductionTotal, '6,519')
  assert.equal(app.resultEl.dataset.status, 'mismatch')
  assert.equal(app.statusEl.textContent, '3 totals differ')

  app.setValue(discDeductionTotal, '   ')
  assert.equal(app.resultEl.dataset.status, 'mismatch')
  assert.equal(app.statusEl.textContent, 'Both totals differ')
  assert.equal(app.issuesOf('printed')[2].hidden, true)
  assert.equal(discDeductionTotal.getAttribute('aria-invalid'), 'false')
})

test('browser demo validates malformed optional deduction subtotal with inline help', () => {
  const app = mountDemo()
  app.clickCase('balanced')
  const deductionTotal = app.inputsOf('printed')[2]
  app.setValue(deductionTotal, '10,00')
  assert.equal(app.resultEl.dataset.status, 'invalid')
  assert.equal(deductionTotal.getAttribute('aria-invalid'), 'true')
  assert.equal(app.issuesOf('printed')[2].hidden, false)
  assert.match(app.issuesOf('printed')[2].textContent, /valid INR amount/)
})

test('browser demo preserves missing-earning behavior independently of calculated deductions', () => {
  const app = mountDemo()
  app.clickCase('missing')
  assert.equal(app.resultEl.dataset.status, 'incomplete')
  assert.match(app.receiptText(), /Total deductions Calculated ₹6,518\.00/)
  app.setValue(app.inputsOf('earnings')[2], '4,260')
  assert.equal(app.resultEl.dataset.status, 'match')
  assert.equal(app.statusEl.textContent, 'Both totals match')
})

test('payslip-check HTML and CSS keep live region focused and links visibly focusable', () => {
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8')
  const css = readFileSync(new URL('../style.css', import.meta.url), 'utf8')
  assert.match(html, /<div class="result" aria-live="polite" aria-atomic="true">/)
  assert.doesNotMatch(html, /<section class="output"[^>]*aria-live=/)
  assert.match(css, /a:focus-visible/)
})
