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
