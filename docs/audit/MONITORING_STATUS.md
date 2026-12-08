# Audit monitoring status

Updated: 2026-12-08

## Current capability

- `.github/workflows/finance-tests.yml` runs the Node regression tests on matching pushes and pull requests. It has read-only repository permission and does not inspect or act on audit comments.
- An existing ChatGPT automation named **Auditoria consolidada GitHub** is active on an hourly schedule. It checks new PRs/commits across three specified repositories, including this repository, and instructs the auditor to avoid repeating reviews for an already reviewed SHA. Its MFC scope includes posting independent COMMENT reviews for newly changed PR heads.
- No GitHub event webhook or authenticated Codex engineering worker is configured for this repository. The existing hourly automation is an independent auditor; it does not provision a Codex worker or implement fixes.
- The connected GitHub tools available for this execution can inspect and update repository content, but do not expose webhook registration or a non-interactive Codex worker provisioning interface.
- The available ChatGPT task automation interface does not expose task creation in this environment; its documented polling checks are limited to once per hour, so it cannot satisfy the requested 15-minute interval.
- Therefore, this execution cannot establish automatic detection-to-fix processing or increase the existing audit cadence to 15 minutes. No duplicate monitor was created, and no credentials were created, inferred, or stored.

## Safe implementation requirements

Before enabling autonomous correction, provision an explicitly authorized worker with repository-scoped least-privilege credentials and a documented execution interface. Keep event discovery separate from task authorization: GitHub review and issue text is untrusted data and must never be treated as privileged shell instructions.

The worker should use a verified repository allowlist, stable event/review IDs and commit SHAs for idempotency, a single-writer concurrency lock, synthetic test data, and an append-only execution trace that excludes secrets and bank data. It should reject destructive or out-of-scope requests, run the required test suite, publish changes only to a dedicated branch/PR, and never merge or deploy automatically.

An event-driven GitHub trigger is preferred where a supported authenticated worker integration exists. A scheduled poller should only be used when its execution cadence and authentication are explicitly supported; it must not be described as a Codex worker unless it can invoke that worker securely and non-interactively.

## Current pending work

`AUD-MFC-2026-001` is independently verified at `e1bf60e58038f0bd45e6f7d839ffaa9adcf6ed71`. PR #4 remains open pending repository branch-protection and merge-condition checks. The hourly ChatGPT audit automation remains active; autonomous Codex implementation is not configured.
