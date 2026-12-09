# My Finance Control architecture

## Runtime and trust boundaries

My Finance Control is a static, local-first web application. GitHub Pages serves HTML, JavaScript, CSS, and the web manifest; there is no application server and the UI does not send bank data to the repository. The Mac Bank Bridge is a separate local utility that retrieves read-only bank data and produces an encrypted `.mfc` export.

The browser stores user state in `localStorage` under `finance-control-public-v2`. This storage is not encrypted at rest. The application warns before exporting a plaintext JSON backup. The Mac export uses an encrypted envelope and is decrypted on the user's device with the transfer password.

## Data flow

1. The Mac utility fetches account balances and transactions, summarizes them, and writes an AES-GCM encrypted `.mfc` file.
2. `bank-accounts.html` decrypts the selected file in the browser, then passes the parsed snapshot to `finance-core.js` for schema and data validation.
3. Before any import is persisted, the page checks snapshot freshness and computes account balance changes. Transactions are merged by their imported IDs, so reimporting a snapshot preserves history without duplicating identified movements.
4. Account roles and verified Caixa Classic available-credit semantics are attached to the bank/account reference, not to array position.
5. `finance-core.js` supplies shared cash, debt, and data-quality calculations to the dashboard and intelligence pages.

## Financial calculation boundaries

- `bankCash` counts only EUR current and savings accounts explicitly classified in `accountRoles`; credit accounts are excluded. A bank snapshot with no reconciled cash account yields unavailable cash, not a legacy balance.
- `creditCard` calculates Caixa Classic used credit only when the exact account reference has a user-verified available-credit policy and a valid contractual limit. Otherwise it reports an estimate or unverified value.
- `anchorEstimate` labels debt calculated from a dated reference and later imported debits or manually confirmed payments as an estimate. Manual confirmation timestamps must be explicit UTC (`Z`), belong to the `YYYY-MM` map key in UTC, and not be later than the calculation cutoff. Month-key semantics are UTC. Imported transactions are date-only UTC calendar dates: they count only when on/after the anchor and no later than both the calculation cutoff's UTC date and the source snapshot's UTC date (inclusive day boundaries). Future-dated bank debits are excluded and surfaced as warnings. A Credibom bank debit is reconciled with a manual confirmation only when it is the sole candidate within seven calendar days, its payee matches, and its amount is within €0.01; otherwise the confirmation is surfaced as ambiguous and is not silently applied. The bank debit itself remains counted once. Warning counts and safe review guidance are displayed on Overview, Bank Accounts, and Financial Intelligence.
- Credibom's remaining scheduled instalments, including interest, are a payment-schedule estimate. They are never used as principal, as a liability in net worth, or as the amortization base. Net worth and amortization require a separately entered principal amount and statement date; without these, net worth is incomplete and amortization is unavailable.
- The shared debt engine reports aggregate liabilities as incomplete while Credibom principal is unconfirmed; its scheduled-payment estimate is not folded into `activeDebtTotal`.
- `snapshotDiff` reports balance changes and account additions/removals. A balance delta is not automatically income or spending.

## Code and validation

- `finance-core.js`: shared pure calculation and `.mfc` validation functions.
- `bank-accounts.html`: encrypted import, account reconciliation, transaction categorization, and local history.
- `index.html`: dashboard, planning inputs, manual movements, and plaintext JSON backup warning.
- `financial-intelligence.html` and `financial-intelligence-v7.html`: planning and analysis views.
- `tests/finance-core.test.js`: synthetic financial and validation regressions.
- `tests/verify-pages.test.js`: static page syntax and shared-engine checks.
- `.github/workflows/finance-tests.yml`: runs the Node tests for relevant changes.

Category rules and transfer pairing currently live in the bank-import page, while the core owns shared balances and debt calculations. Keep financial formulas in the shared core when a rule is used by multiple pages. Real Safari/iPhone end-to-end testing and restore testing remain manual validation areas.
