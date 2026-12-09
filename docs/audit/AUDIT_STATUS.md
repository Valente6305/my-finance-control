# Audit status

Updated: 2026-12-09
Default branch baseline: `main` at `14a3f06261a69390047d1b422baa46fd73c1f75d`

## Current findings

| Audit ID | Severity | GitHub issue | Finding | Status |
|---|---|---|---|---|
| AUD-MFC-2026-001 | P2 / Medium | [#3](https://github.com/Valente6305/my-finance-control/issues/3) | Impossible Gregorian transaction dates such as `2026-02-31` passed snapshot validation. | Verified |
| AUD-MFC-2026-002 | P2 / Medium | [#5](https://github.com/Valente6305/my-finance-control/issues/5) | Manually confirmed Credibom payments were not included in the anchored debt estimate. | Verified (scoped) |
| AUD-MFC-2026-003 | P2 / Medium | [#8](https://github.com/Valente6305/my-finance-control/issues/8) | Manual payment confirmation timestamps did not enforce UTC period consistency or cutoff. | Verified (scoped) |
| AUD-MFC-2026-004 | P2 / Medium | [#9](https://github.com/Valente6305/my-finance-control/issues/9) | Month-only deduplication could hide a manual payment when an unrelated debit occurred that month. | Verified (scoped) |
| AUD-MFC-2026-005 | P1 / High | [#7](https://github.com/Valente6305/my-finance-control/issues/7) | Remaining scheduled Credibom instalments, including interest, were used as principal and net-worth liability. | Verified (scoped) |
| AUD-MFC-2026-006 | P2 / Medium | [#10](https://github.com/Valente6305/my-finance-control/issues/10) | Imported Credibom debits after the valuation cutoff or source snapshot were subtracted from the estimate. | Verified (scoped) |
| AUD-MFC-2026-007 | P2 / Medium | [#11](https://github.com/Valente6305/my-finance-control/issues/11) | Ambiguous Credibom reconciliation warnings were not shown on the financial screens. | Verified (scoped) |

The correction is on `fix/MFC-3-reject-impossible-transaction-dates`. ChatGPT's independent audit [review of PR #4](https://github.com/Valente6305/my-finance-control/pull/4#pullrequestreview-6239367694) verified the calendar-date fix at head commit `e1bf60e58038f0bd45e6f7d839ffaa9adcf6ed71` on 2026-12-08. It checked the import validation path and synthetic valid/invalid dates and reported no blocking findings in the changed logic. GitHub Actions run #18 passed for that head. The PR remains open; repository branch-protection and merge requirements have not yet been confirmed.

Findings `AUD-MFC-2026-002` through `007` are tracked on `fix/MFC-5-confirmed-credibom-payments`, linked to PR #6. Historical negative reviews are preserved in the validation report. The auditor's final scoped verification [reviewed PR #6](https://github.com/Valente6305/my-finance-control/pull/6#pullrequestreview-6271364040) at exact head `c93651114e0d15a111f99a8f81bb40ed2bdc2cd9` and technically verified all six findings; GitHub Actions run [#83](https://github.com/Valente6305/my-finance-control/actions/runs/48434158726) passed on that head. This scope does not include Safari/iPhone end-to-end testing or reconciliation against a real bank statement. PR #6 remains stacked on PR #4, which is still open and draft; do not merge or deploy until PR #4's requirements are met and PR #6 is retargeted and rechecked. No merge or deployment was performed.

## Previous audit record

The earlier repository audit and phased roadmap are retained in [`../auditoria-e-roadmap-2026-11.md`](../auditoria-e-roadmap-2026-11.md). It documents prior import validation, balance reconciliation, category overrides, unverified debt semantics, and plaintext-backup warnings. No separately numbered historical audit findings were present in that record at this review.

## Repository coordination snapshot

At the start of this cycle, GitHub reported no open issues or pull requests. The default branch was `main`; the two existing feature branches were `feature/finance-intelligence-v6` and `feature/mfc-debt-reconciliation`. Neither had an open PR, and their diffs from `main` removed substantial current code, so they were not used as a base for this fix.
