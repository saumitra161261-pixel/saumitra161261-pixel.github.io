# VetanIQ Payslip Check

A dependency-free JavaScript module for checking one INR salary statement. Give it the earnings, deductions and printed totals as text. It recalculates gross and net pay in integer paise and tells you exactly where the figures differ.

A match confirms the arithmetic of the supplied rows. It cannot detect two omitted rows that cancel one another, verify the document, determine entitlements, extract text or calculate tax.

For a quick trial, open the [offline edition](./offline/Payslip-Check.html) on GitHub, choose **Download raw file** and open the saved file in a browser. Select **Two errors** to reproduce the example below.

## Reproduce a discrepancy

Run these commands from the `payslip-check` folder with Node.js 22 or newer. There is no install step.

```sh
node --test
node cli.js < examples/balanced.json
node cli.js < examples/discrepancy.json
```

The last command intentionally exits with code 1. The fictional entries have ₹42,600 in basic pay, ₹22,578 in dearness allowance, ₹4,260 in housing allowance and a single deduction of ₹6,518.

| Total | Printed | Calculated from rows | Printed minus calculated |
| --- | ---: | ---: | ---: |
| Gross | ₹71,188 | ₹69,438 | +₹1,750 |
| Net | ₹62,410 | ₹62,920 | −₹510 |

Net comes directly from the line items. Using the printed gross as the starting point could allow two incorrect totals to hide the same mistake.

## Try the browser demo

For a portable copy, run `node build-offline.js > Payslip-Check.html` from this folder. Open the resulting file in your browser. It contains the demo, styles, arithmetic module and MIT notice in one file. No server is required for this copy.

To develop with the source files, run `python3 -m http.server 8000 --bind 127.0.0.1` from this directory and open [the local page](http://127.0.0.1:8000/). Select **Missing figure**, then enter `4,260` as the housing allowance. Both totals should match. You can also enter a printed subtotal in **Total deductions (optional)** to verify it independently—leaving it blank keeps it omitted rather than marking the statement incomplete. Change any amount by a single paisa to see the difference.

The browser uses the [same module](./check.js) as the CLI. It has no document upload, analytics or persistent storage. Use invented examples. The CLI prints the supplied and calculated totals to standard output, so keep real payroll records out of shared logs.

## Use in JavaScript

```js
import { checkPayslip } from './check.js'

const result = checkPayslip({
  earnings: ['₹1,20,000', '2,500.50'],
  deductions: ['6,000', '250.25'],
  deductionTotal: '6,250.25',
  gross: '1,22,500.50',
  net: '1,16,250.24'
})

console.log(result.status)                 // mismatch
console.log(result.checks.net.difference)  // -0.01
```

### Input rules

| Field | Required input |
| --- | --- |
| `earnings` | One or more signed decimal strings. Negative adjustments are allowed. |
| `deductions` | Non-negative decimal strings. An explicit empty array means no deductions. |
| `gross`, `net` | Printed amounts, each as a decimal string. |
| `deductionTotal` | Optional printed deduction subtotal. Omit it if there is no printed subtotal. |

Each list accepts at most 1,000 entries. Each amount accepts up to 64 characters, including surrounding whitespace. Plain digits, Indian grouping (`1,23,456`) and international grouping (`123,456`) work. An optional sign can precede ₹ or INR. Up to two decimal places are accepted. Convert numeric input to exact decimal text at the source.

Use `null` for an unreadable amount. Blank fields also stay unknown. The module rejects extra keys, malformed grouping, JSON numbers, negative deductions and fractional paise. It never rounds. Supply every earning and deduction exactly once. Keep subtotals out of the item lists.

### Reading a result

| Overall status | CLI exit | What to check |
| --- | ---: | --- |
| `match` | 0 | Every required amount is present and all comparisons agree. |
| `mismatch` | 1 | Review signed differences against the document. |
| `incomplete` | 2 | Supply missing amounts or restore omitted rows. |
| `invalid` | 2 | Correct the shape or format listed in `issues`. |

Invalid input takes priority over missing values, followed by mismatches. Independent comparisons remain visible even when a different field needs attention. Each entry in `checks` contains `calculated`, `printed`, `difference` and `status`. Unavailable numbers are `null` and unavailable comparisons are `unknown`. Diagnostic paths use zero-based list indices. The CLI expects a single UTF-8 JSON object on standard input, limited to 1 MiB. Unparseable or oversized input produces a generic error on standard error and exit code 2.

## Contributing

See [CONTRIBUTING.md](./CONTRIBUTING.md) for test guidance and an example of a useful issue. All [fixtures](./examples/) are fictional.

## Licence

The [MIT licence](./LICENSE) applies to the contents of this folder. The rest of the VetanIQ website and the separate application are outside its scope.
