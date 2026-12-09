# Validation report

## Baseline

- Commit: `14a3f06261a69390047d1b422baa46fd73c1f75d` (`main`)
- Runtime: Node.js `v17.5.0`
- `node tests/finance-core.test.js`: passed.
- `node tests/verify-pages.test.js`: passed.
- Reproduction: a synthetic snapshot containing transaction date `2026-02-31` returned `valid: true` before the fix.
- GitHub combined status query for the baseline returned no status entries; this is not evidence that CI passed.

## Current change

- Issue: [#3 — reject impossible calendar dates](https://github.com/Valente6305/my-finance-control/issues/3)
- Branch: `fix/MFC-3-reject-impossible-transaction-dates`
- `finance-core.js` now checks that an ISO date round-trips through the calendar.
- Tests cover valid leap day `2028-02-29` and invalid dates `2026-02-29`, `2026-02-31`, and `2026-04-31`.
- `node tests/finance-core.test.js`: passed after the change.
- `node tests/verify-pages.test.js`: passed after the change.
- `git diff --check`: passed.
- GitHub Actions workflow run #18 for audited head `e1bf60e58038f0bd45e6f7d839ffaa9adcf6ed71`: completed successfully.
- Test data is synthetic; no banking data or credentials were used.

## Independent audit

- ChatGPT's [independent review of PR #4](https://github.com/Valente6305/my-finance-control/pull/4#pullrequestreview-6239367694), submitted 2026-12-08, reviewed head `e1bf60e58038f0bd45e6f7d839ffaa9adcf6ed71` and marked `AUD-MFC-2026-001` **Verified** for the scoped calendar-date fix.
- The review independently exercised synthetic Gregorian date cases, confirmed validation precedes local persistence, and reported no blocking finding in the changed logic.
- The PR remains open pending confirmation of branch protection and required merge conditions. No merge was performed.
- Safari/iPhone end-to-end testing and broader snapshot timestamp/date consistency remain separate follow-up work; they were not covered by this scoped verification.

## Credibom payment confirmation correction

- Issue: [#5 — apply manually confirmed Credibom payments](https://github.com/Valente6305/my-finance-control/issues/5)
- Finding: `AUD-MFC-2026-002` (P2 / Medium), status Ready for Verification.
- Reproduction before the fix: a synthetic €6,200 anchor with a later manually confirmed €210.74 Credibom payment and no imported matching debit still returned €6,200.
- The debt estimate now applies valid manual confirmations dated after the anchor. When a matching imported bank debit exists for that month, its actual amount replaces the manual confirmation to prevent double counting.
- Regression coverage includes manual-only payments, a bank debit plus manual confirmation in the same month, and pre-anchor/invalid/non-positive confirmations.
- The confirmation button now records the actual amount entered by the user. An undated legacy balance is deliberately left unchanged because earlier payments may already be included in it; the UI now explains that a dated reference is required.
- Credibom values based on the “remaining scheduled payments including interest” reference are labelled as future-installment estimates, not lender-confirmed principal. Shared-core asset and liability calculations are otherwise unchanged.
- Local Node regression tests and `git diff --check` pass. GitHub Actions run #32 passed for PR #6 head `4e2a865db2eb45167ffd18ee538fcf3c548a1b43`; independent review is pending.
- The amount remains an estimate; it does not replace a lender statement and does not model new interest or fees.

## Follow-up audit findings from PR #6

- The auditor's [review of PR #6](https://github.com/Valente6305/my-finance-control/pull/6#pullrequestreview-6269124877) checked head `ccfd164d1636d2424baac164d136ed5ffc93ca77`, marked the new findings **NOT VERIFIED**, and requested changes for `AUD-MFC-2026-003`, `004`, and the Credibom principal model issue. Issues: [#8](https://github.com/Valente6305/my-finance-control/issues/8), [#9](https://github.com/Valente6305/my-finance-control/issues/9), and [#7](https://github.com/Valente6305/my-finance-control/issues/7).
- UTC semantics: `paymentConfirmations` keys are `YYYY-MM` in UTC. A confirmation is accepted only with an explicit ISO UTC `Z` timestamp, a valid calendar date, a matching UTC month key, a positive amount, and a timestamp no later than the calculation cutoff. Invalid, inconsistent, and future entries produce visible warnings.
- Reconciliation: a manual Credibom confirmation is replaced by a bank debit only when exactly one matching-payee debit is within seven calendar days and differs by no more than €0.01. No nearby candidate means the manual confirmation remains counted; multiple or mismatched candidates are shown as ambiguous and not applied. The bank debit remains counted once.
- Principal model: remaining scheduled instalments including interest remain an estimate of future payments. They are no longer used as principal, net-worth liability, or amortization base. Those views require a separate principal value and statement date; otherwise net worth is incomplete and amortization unavailable. Historical net-worth rows created under the old logic have not been recalculated and should be treated as legacy estimates.
- Synthetic regression cases cover UTC period/cutoff validation and exact, unmatched, nearby mismatched, and ambiguous bank candidates. Financial Intelligence now requires separately dated principal before calculating net worth or amortization.
- The shared core now returns `activeDebtTotal: null` with `liabilityStatus: incomplete-principal` while Credibom principal is unconfirmed, so a scheduled-payment estimate cannot leak into a total-liability field.
- Status: implemented and published to PR #6. Local Node regression tests, page checks, and `git diff --check` passed. GitHub Actions run [#59](https://github.com/Valente6305/my-finance-control/actions/runs/48432185653) passed for code head `d4533079095a1c24cb01a823440f02177765e932` (run #49 also passed for the preceding code head). Independent audit of the corrected head remains pending. No merge or deployment was performed.

## Re-audit findings AUD-MFC-2026-006 and 007

- The auditor's [re-audit](https://github.com/Valente6305/my-finance-control/pull/6#pullrequestreview-6269124877) reviewed head `0f0c7cd168c3a1a357ef58a9337d09a657c38f87`, verified findings 002–005 within scope, and added two blockers: imported future-dated bank debits were counted, and ambiguity warnings were not rendered by the app.
- Issues: [#10 — bank debit as-of cutoff](https://github.com/Valente6305/my-finance-control/issues/10) and [#11 — visible reconciliation warnings](https://github.com/Valente6305/my-finance-control/issues/11).
- Bank transaction dates are date-only UTC. A debit now counts only when it is on or before both the valuation cutoff UTC date and the source snapshot UTC date. The snapshot date is inclusive because the imported records carry no time-of-day; later-dated debits are excluded and produce a warning. Regression cases cover after-cutoff, after-snapshot, and inclusive snapshot-day entries.
- Overview, Bank Accounts, and Financial Intelligence now display a warning count and instruct the user to compare date and amount with the statement, verify a match before adjusting, and avoid counting the same payment twice. Structural page checks assert the warning on all three screens.
- The auditor's final scoped [review of PR #6](https://github.com/Valente6305/my-finance-control/pull/6#pullrequestreview-6271364040) verified findings 002–007 at exact head `c93651114e0d15a111f99a8f81bb40ed2bdc2cd9`. GitHub Actions run [#83](https://github.com/Valente6305/my-finance-control/actions/runs/48434158726) passed for that head. This verification used synthetic data; Safari/iPhone end-to-end testing and real-bank-statement reconciliation remain unverified user acceptance tests, not evidence of lender-confirmed principal.
- The earlier negative audit reviews are intentionally retained above to preserve the review history. PR #6 remains open and stacked on PR #4, which is still open/draft. Do not merge or deploy until PR #4's requirements are met, PR #6 is retargeted to `main`, and the resulting diff and CI are rechecked. No merge or deployment was performed.
