# Audit status

Updated: 2026-12-08
Default branch baseline: `main` at `14a3f06261a69390047d1b422baa46fd73c1f75d`

## Current findings

| Audit ID | Severity | GitHub issue | Finding | Status |
|---|---|---|---|---|
| AUD-MFC-2026-001 | P2 / Medium | [#3](https://github.com/Valente6305/my-finance-control/issues/3) | Impossible Gregorian transaction dates such as `2026-02-31` passed snapshot validation. | Verified |
| AUD-MFC-2026-002 | P2 / Medium | [#5](https://github.com/Valente6305/my-finance-control/issues/5) | Manually confirmed Credibom payments were not included in the anchored debt estimate. | Ready for Verification |

The correction is on `fix/MFC-3-reject-impossible-transaction-dates`. ChatGPT's independent audit [review of PR #4](https://github.com/Valente6305/my-finance-control/pull/4#pullrequestreview-6239367694) verified the calendar-date fix at head commit `e1bf60e58038f0bd45e6f7d839ffaa9adcf6ed71` on 2026-12-08. It checked the import validation path and synthetic valid/invalid dates and reported no blocking findings in the changed logic. GitHub Actions run #18 passed for that head. The PR remains open; repository branch-protection and merge requirements have not yet been confirmed.

Finding `AUD-MFC-2026-002` is implemented on `fix/MFC-5-confirmed-credibom-payments`, linked to issue #5 and PR #6. Manually confirmed payments now reduce the estimate only after the stored anchor date; matching bank debits take precedence for the same month. GitHub Actions run #34 passed; independent review is pending.

## Previous audit record

The earlier repository audit and phased roadmap are retained in [`../auditoria-e-roadmap-2026-11.md`](../auditoria-e-roadmap-2026-11.md). It documents prior import validation, balance reconciliation, category overrides, unverified debt semantics, and plaintext-backup warnings. No separately numbered historical audit findings were present in that record at this review.

## Repository coordination snapshot

At the start of this cycle, GitHub reported no open issues or pull requests. The default branch was `main`; the two existing feature branches were `feature/finance-intelligence-v6` and `feature/mfc-debt-reconciliation`. Neither had an open PR, and their diffs from `main` removed substantial current code, so they were not used as a base for this fix.
