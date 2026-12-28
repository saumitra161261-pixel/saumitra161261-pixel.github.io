# Contributing to Payslip Check

A useful report starts with the smallest fictional statement that reproduces a problem. Give the runtime or browser version, the expected result and the actual result.

For example, a rounding report could use this input.

```json
{"earnings":["100.10","0.20"],"deductions":["0.01"],"gross":"100.30","net":"100.28"}
```

The expected net is 100.29. The printed net is one paisa lower, so the result should be `mismatch` with a net difference of `-0.01`.

Please leave real employee names, identifiers, payslips, screenshots and employer records out of issues, patches and fixtures.

## Before proposing a change

1. Reproduce the issue with synthetic values and add a failing case in [test](./test/).
2. Keep parsing and arithmetic in [check.js](./check.js). Both the browser and the command line use this module.
3. When the demo, module, licence or build script changes, regenerate the download from this directory with `node build-offline.js > offline/Payslip-Check.html` using a shell that preserves UTF-8. Run `node --test` from this directory. If the input contract changes, include a malformed example as well as a valid one.
4. For visual changes, try all three examples, keyboard navigation, a narrow screen, adding a row and removing the last deduction. Check the browser network panel while editing. Entries must stay local.
5. Explain the change and its limits in the pull request. Update the input table for any new accepted notation.

## Open questions

- How should a document represent a separately printed rounding adjustment? Include a fictional example with a positive adjustment and one with a negative adjustment.
- Which salary formats display deductions as negative values? Describe the printed convention before proposing a change. Silently changing signs could double-count a deduction.
