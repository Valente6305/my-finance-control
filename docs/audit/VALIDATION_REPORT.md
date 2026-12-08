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
- GitHub Actions workflow run #17: completed successfully.
- Test data is synthetic; no banking data or credentials were used.

## Remaining verification

Independent review of the proposed PR is still pending. No Safari/iPhone end-to-end run was performed for this validation.
