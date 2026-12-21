# 6. Transaction Source Interface

Status: Accepted (2026-12-21)

## Context

The dashboard needs a customer's details, account, categories and transactions. In production these come from a bank's API, which returns pages of transactions, can be slow and can fail. The app must not depend on one particular provider, and the demo must show slow and failing behaviour without any scenario code in the UI or the spending logic. The mock must be easy to read and change, and should behave like an API response rather than a simulation.

## Options considered

What the source offers:

- **Five requests, shaped like a bank API (chosen):** `getCustomer` (an ID, a display name and a short description), `getAccount`, `listTransactions` (a date range, newest first, one page at a time), `getTransaction` and `listCategories`. Sorting, search and filters belong to the spending service, which is ours to test and change.
- **Sorting, search and filters in the source as well:** less work for the spending service, but every provider would have to support our exact filters, and the mock would need its own query engine.

How paging works:

- **The last transaction's ID as the cursor (chosen):** the source has one order (newest first), so the next page starts after that ID. An ID that isn't in the range throws an error with the code `INVALID_CURSOR`.
- **An encoded cursor with the sort key:** needed only when the source sorts in several ways, which it no longer does.

How the mock data is made:

- **JSON files for fixed data, code only where it helps (chosen):** categories, monthly bills, merchants per category, customers with their balances, and the overdrawn customer's story are JSON. Code stamps each month's bills, adds a few generated purchases per category, cuts the month at the injected `now` and marks recent card purchases as pending.
- **A fixed JSON list of transactions:** simplest, but it goes stale and cannot follow the current date.

Where the demo scenarios live:

- **One check in the file that picks the source (chosen):** in `index.ts`, every request for the slow-connection customer takes two seconds, and the service-problem customer's requests fail when they start before the default period. Other customers are unaffected, and nothing else knows the scenarios exist.
- **Flags or branches in the UI:** quick, but scenario code would spread through the app and ship to production.

## Decision

- `TransactionSource` has the five requests above. Money is integer cents. Dates and month boundaries use `Africa/Johannesburg`.
- `listTransactions` takes a range, `first` (capped at 100) and an optional `after` cursor. It returns the items, an end cursor and whether another page exists.
- Each transaction has a `status`: `COMPLETED`, `PENDING` or `DECLINED`. A pending transaction has no posting date. A declined one never moved money, and the only reason is insufficient funds. The spending service, in a later change, leaves declined items out of totals and insights.
- The current balance is stored per customer, as a bank would return it. The available balance adds the pending transactions.
- The mock covers 24 full months plus the current month. Each month has a salary, the usual bills and about 30 to 50 payments. A month's random numbers come from the customer's ID and the month, so past months never change. Card purchases clear two days after they happen, so today's and yesterday's are pending.
- Demo customers: sample, new customer, slow connection, service problem and overdrawn. Each has an opaque ID with a `cus_` prefix and an account ID with an `acc_` prefix, as a bank would issue, and the scenario is its description, never its ID. The overdrawn customer has a negative balance and a few declined payments, including a grocery shop that is declined, topped up from a savings transfer and paid again. These are dated in days before today, so the story is always recent.
- The spending layer depends on the `TransactionSource` interface and never imports the mock. A lint rule and a test enforce this.
- In production, the status, posting date and balances come from the provider. The code that sets them is part of the mock only.

## Consequences

- A real provider replaces the mock by implementing five requests. No other layer changes.
- Totals and insights read a range by walking its pages. At about 50 payments a month, a year is a handful of pages.
- The stored balances don't add up exactly from the listed transactions. That is acceptable for a demo, and a real API returns balances the same way.
- Changing the demo data, such as a bill amount or a merchant, is a JSON edit.
