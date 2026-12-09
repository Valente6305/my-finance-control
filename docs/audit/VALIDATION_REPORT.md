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
