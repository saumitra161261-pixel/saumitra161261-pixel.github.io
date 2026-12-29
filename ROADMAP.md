# VetanIQ Roadmap & Maintenance Log

This document records the repository audit, prioritized development roadmap, HTTPS deployment notes, beginner-friendly contribution tasks, and ongoing maintenance log for VetanIQ Payslip Check.

> **Licence scope:** Only the `payslip-check/` directory is covered by the MIT licence (`payslip-check/LICENSE`). All examples and fixtures use synthetic data exclusively.

## 1. Repository Audit Summary (29 December 2026)

### Baseline Strengths
- Zero runtime or development dependencies; pure ES modules on Node.js >=22.
- Exact `BigInt` integer-paise arithmetic in `payslip-check/check.js`, strict validation for Indian (`1,23,456`) and international (`123,456`) digit grouping, no implicit rounding, no silent zero substitution for `null`/blank values, and no input mutation.
- Fails closed on unexpected keys, sparse arrays, JSON numbers, negative deductions, malformed input, and oversized CLI stdin (>1 MiB) without echoing raw records.
- Strict CSP (`default-src 'none'`, `connect-src 'none'`, `form-action 'none'`) and content-hashed SHA-256 CSP in the reproducible single-file offline build (`payslip-check/offline/Payslip-Check.html`).
- GitHub Actions workflow `.github/workflows/payslip-check.yml` passed on `main` (commit `bffeef1`, run `52355577904`, Node 24) and local `node --test` passed all 26 baseline tests on Node `v22.23.5`.
- Separate static landing page (`index.html`) verified by `tests/illustration.test.mjs`.

### Issues & Gaps Identified
1. **Browser UI missing `deductionTotal` (addressed in this branch):** `check.js` supported optional printed `deductionTotal`, but `demo.js` did not expose the field or handle 3-check headings.
2. **Screen-reader live region too broad (addressed in this branch):** `aria-live="polite" aria-atomic="true"` wrapped `.output`, causing static guidance text (`.method`) to be re-announced on every keystroke.
3. **Missing `a:focus-visible` style in `payslip-check/style.css` (addressed in this branch):** The mobile jump link lacked the shared `#1675b0` focus ring.
4. **No automated tests for `demo.js` (addressed in this branch):** Added dependency-free `payslip-check/test/demo.test.js` covering the real DOM update logic.
5. **Unicode minus copy/paste friction (open):** `demo.js` displays negative differences with Unicode minus `−` (U+2212), while `check.js` only accepts ASCII `-` (U+002D) when parsing pasted input.
6. **HTTPS deployment not enforced (requires owner action):** GitHub Pages API reports `cname: "vetaniq.me"`, `html_url: "http://vetaniq.me/"`, `status: "built"`, and `https_enforced: false`.

### HTTPS Deployment Notes (Owner Review Required)
No DNS, CNAME, or GitHub Pages settings were changed. The `pages/health` API endpoint returned HTTP 403 for the integration token, and direct DNS checks to `vetaniq.me` are restricted inside the remote sandbox. To enable HTTPS cleanly:
1. Confirm `A`/`AAAA` DNS records for `vetaniq.me` point to GitHub Pages IPs and check that no `CAA` record blocks Let's Encrypt.
2. In repository **Settings → Pages**, verify certificate status and enable **Enforce HTTPS** once provisioned.
3. Verify `https://vetaniq.me/` and `https://vetaniq.me/payslip-check/` from a standard browser/network.

## 2. Prioritized Roadmap

### P0 — Next Immediate Release (`v0.2.0`)
- [x] Expose optional printed `deductionTotal` in the browser UI while omitting blank values.
- [x] Fix dynamic headings (2 vs 3 checks), narrow `aria-live`, add `a:focus-visible`, improve inline validation messages, and refine 3-card mobile receipt CSS.
- [x] Add dependency-free regression tests for `demo.js` and regenerate `offline/Payslip-Check.html`.
- [ ] Review and merge PR, verify live site deployment, and tag `v0.2.0` once approved.
- [ ] Add printable reconciliation summary (`@media print` styling) with clear disclaimer and synthetic-data reminder.

### P1 — Core Product Expansion
- [ ] Editable line-item labels and optional categories for earnings and deductions (e.g., Basic, DA, HRA, Special Allowance; PF/NPS, Tax/TDS, Professional Tax) while preserving `check.js` compatibility.
- [ ] Multi-month & annual salary reconciliation view (checking each month independently plus exact paise annual sums, flagging missing months without substituting zero).
- [ ] Privacy-preserving local CSV import and export (client-side only, formula-injection safe escaping, strict decimal-string parsing, no uploads).
- [ ] Decide on Unicode minus (`−`, U+2212) normalization policy and explicitly document or test it.

### P2 — Open-Source & Adoption Foundations
- [ ] Add a `SECURITY.md` note reinforcing local-only execution and synthetic-only issue reports.
- [ ] Prepare concise usage tutorials and copy-paste CLI recipes using synthetic datasets (e.g., checking batch JSON lines in Node/shell).
- [ ] Review genuine feedback and issue reports as users try the tool.

## 3. Known Limitations
- Matches confirm arithmetic consistency of supplied rows only; they cannot detect omitted rows that cancel out, verify authenticity of source documents, or compute tax liability.
- Negative deductions and fractional paise are rejected by design.
- Printed rounding adjustments and negative-printed-deduction conventions remain open design questions (see `payslip-check/CONTRIBUTING.md`).
- `demo.js` currently keeps all entries in memory only and intentionally does not persist data to `localStorage`.

## 4. Beginner-Friendly Contribution Ideas
1. **Test coverage:** Add edge-case tests in `payslip-check/test/check.test.js` for Indian grouping boundaries (crore/lakh transitions like `1,00,00,000.00` and `99,99,999.99`).
2. **Documentation:** Add a short worked example showing how to check a payslip with zero deductions using `cli.js`.
3. **Accessibility:** Audit tab order, label associations, and contrast ratios at 320px, 375px, 768px, and 1280px viewports and report findings with synthetic inputs.
4. **Print CSS:** Propose a clean `@media print` layout for `payslip-check/style.css` that hides action buttons and preserves clear tabular rupee alignment.

## 5. Development Log

| Date | Branch / Commit | Summary | Tests | Status |
| --- | --- | --- | --- | --- |
| 2026-12-23 | `f29ab2d` (`main`) | Initial Payslip Check module, CLI, demo, tests, and landing-page illustration fix | Passing (CI) | Merged |
| 2026-12-28 | `bffeef1` (`main`) | Reproducible single-file offline HTML download and parity test | 26/26 passing (CI `52355577904`) | Merged |
| 2026-12-29 | `feat/browser-deduction-total-and-a11y` | Full audit, `ROADMAP.md`, optional `deductionTotal` in browser UI, a11y/mobile fixes, `test/demo.test.js`, regenerated offline build | 31/31 passing (local Node `v22.23.5`) | Open for review |

### Next Highest-Priority Task
After this PR is reviewed and merged, add `@media print` styling for clean printable single-payslip checks and prepare the `v0.2.0` release tag and notes.
