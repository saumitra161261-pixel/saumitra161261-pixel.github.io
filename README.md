# VetanIQ · Payslip Check

**Review a payslip before preparing a salary statement.** VetanIQ is an early-stage project for Indian salary records. It explores how to keep extracted document values, arithmetic checks and human review separate.

[Checker source](./payslip-check/check.js) · [API and CLI guide](./payslip-check/) · [Tests](./payslip-check/test/) · [Preview locally](#preview-locally) · [Contribute](./CONTRIBUTING.md) · [Report a problem](https://github.com/saumitra161261-pixel/saumitra161261-pixel.github.io/issues/new/choose)

## Run the open-source checker

[Payslip Check](./payslip-check/) is a standalone JavaScript tool for testing whether earnings, deductions and printed totals agree. It handles Indian number grouping, compares exact paise and flags missing figures. Try a browser demo with fictional examples, import the module or pass JSON to the command line.

**Try it without installing anything.** Open [Payslip-Check.html](./payslip-check/offline/Payslip-Check.html) on GitHub and select **Download raw file**. Open the saved HTML in a browser, choose **Missing figure** and enter `4,260` for the house rent allowance. Both totals should now agree.

**For developers.** Run these commands from a clone of this repository with Node.js 22 or newer. No packages or API keys are required.

```sh
node --test
node payslip-check/cli.js < payslip-check/examples/balanced.json
node payslip-check/build-offline.js > Payslip-Check.html
```

The generated file matches the download byte for byte. Select **Two errors** to reproduce a gross difference of +₹1,750 and a net difference of −₹510.

The [MIT licence](./payslip-check/LICENSE) covers the `payslip-check/` folder only. This repository also hosts the VetanIQ website. The document parser, employer templates and statement generator live separately.

## A worked example

Imagine that a scanner reads the printed totals clearly but misses an allowance. A zero and an unreadable field need different treatment. The following fictional figures show why.

| Entry | Amount | Running balance |
| --- | ---: | ---: |
| Basic pay | ₹42,600 | ₹42,600 |
| Dearness allowance | +₹22,578 | ₹65,178 |
| House rent allowance | +₹4,260 | **₹69,438 gross** |
| Pension deduction | −₹6,518 | **₹62,920 net** |

If the housing allowance is unreadable, the visible earnings total ₹65,178. The ₹4,260 gap is a reason to inspect the original row. The difference alone cannot identify the missing allowance.

The review workflow has three checks.

1. **Read the source.** Keep any unreadable value blank and identify the row that needs attention.
2. **Recompute the totals.** Sum the earnings and subtract the deductions from that sum. Compare both results with the printed values. Two incorrect printed totals can agree with each other.
3. **Review the document.** A person confirms the items and the reporting period. A matching total can still hide a missing row or a value assigned to the wrong month.

## Preview locally

With Python 3 installed, run the following commands from a terminal.

```sh
git clone https://github.com/saumitra161261-pixel/saumitra161261-pixel.github.io.git
cd saumitra161261-pixel.github.io
python3 -m http.server 8000 --bind 127.0.0.1
```

Open the [landing page](http://127.0.0.1:8000/) or the [interactive checker](http://127.0.0.1:8000/payslip-check/). The landing page uses a static salary illustration. A [regression test](./tests/illustration.test.mjs) recalculates its totals whenever you run the test suite.

## Feedback

Examples of difficult number formats, ambiguous adjustments and mobile display problems are especially useful. [Report a reproducible problem](https://github.com/saumitra161261-pixel/saumitra161261-pixel.github.io/issues/new/choose) using invented figures. Keep payslips, bank details, screenshots of financial records and employee identifiers out of public discussions.
