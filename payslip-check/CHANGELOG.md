# Changes

## Unreleased

- Add optional **Total deductions (optional)** printed subtotal checking to the browser demo (blank omits the check; entering an amount compares printed vs calculated deductions in integer paise) with dynamic headings for 2 or 3 checks.
- Show calculated deductions even when no printed deduction subtotal is supplied, improve inline validation messages, narrow the `aria-live` region to the result card, add `a:focus-visible` styling, and refine responsive layouts for 3-card receipts and mobile amount inputs.
- Add dependency-free regression tests for the browser demo (`test/demo.test.js`).
- Provide a single-file offline download and check that it matches a fresh build.

## Initial implementation · 23 December 2026

- Recalculate gross and net pay independently from itemised earnings and deductions.
- Accept Indian and international digit grouping and compare amounts in integer paise.
- Distinguish missing, invalid and mismatched figures in a browser demo and a JSON command line interface.
- Include fictional examples for a balanced statement, two discrepancies and an unreadable allowance.
