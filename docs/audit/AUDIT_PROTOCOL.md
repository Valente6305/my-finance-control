# Independent audit protocol

## Roles

- **Engineering:** inspect the repository, reproduce findings, implement fixes, add regression coverage, and document evidence.
- **Independent audit:** review the actual changed code and tests, verify financial/security claims independently, and report actionable findings.
- **GitHub:** keep issues, branches, pull requests, CI results, and audit status traceable.

## Severity and release gates

- **P0 / Critical:** financial corruption, data loss, secret exposure, or serious security vulnerability. Blocks release and merge.
- **P1 / High:** material reconciliation errors, duplicated banking movements, or broken recovery. Resolve before release.
- **P2 / Medium:** incomplete validation or error handling that can misstate results. Resolve before release or document an explicit accepted risk.
- **P3 / Low:** cosmetic, usability, documentation, or minor performance issue. May be scheduled.

## Finding record

Use IDs in the form `AUD-MFC-YYYY-NNN`. Record severity, description, affected code, reproduction/evidence, financial or security impact, required correction, measurable acceptance criteria, status, issue/PR, and implementation/verification commits.

Statuses are **Open**, **In Progress**, **Ready for Verification**, **Verified**, or **Rejected**. Engineering may mark a fix ready for review, but only independent evidence supports **Verified**. Do not close a finding solely because code changed.

## Change workflow

Each change links to a GitHub issue, uses a dedicated branch, passes relevant local tests and required CI, and opens a PR that states financial impact, security impact, test results, limitations, and the exact independent audit request. Keep the PR open until required checks and independent review are complete. Do not bypass branch protection or merge an unaudited critical/high finding.

Tests use synthetic data only. Never include bank files, account identifiers, passwords, private keys, or live transaction data in issues, commits, logs, or test fixtures.

## Monitoring

See [`MONITORING_STATUS.md`](MONITORING_STATUS.md) for the current monitoring capability and the requirements for adding an authenticated worker. A GitHub Actions test runner is not itself a Codex engineering worker.
