# 1. MVP Scope and Data Boundary

Status: Accepted (2026-12-17)

## Context

There is limited time to build version 1. A dashboard with many half-finished features, or with figures that disagree between pages, would be less useful than a smaller one that is complete. The most valuable part is explaining what changed in a customer's spending, so that comes first and everything else supports it.

## Options considered

- **Broad:** add budgets, statements and alerts. It shows more features, but each would get less care, including its loading, empty and error states.
- **Focused (chosen):** explain what changed in spending and finish the pages that support it.

## Decision

Version 1 includes:

- Guest sign-in with a demo customer
- A menu: Overview, Insights, Transactions, theme and sign out
- A period control, kept in the URL
- Overview: balances, money in and out, the main insight and a trend chart
- Insights: spending by category, with the biggest rises and falls
- A page for each category
- Transactions, with search, filters, sorting and paging
- A page for each transaction
- Demo customers that show the empty, slow and error states
- A clear "Page not found" page
- Light and dark mode

The data is mocked and sits behind one server-side interface, `TransactionSource`. The spending logic depends on that interface, never on the mock data.

Not in version 1: statements (PDF, CSV or email), Google sign-in, budgets, forecasts, alerts, AI-written insights, multiple accounts, editing transactions, a real bank integration, feature flags and other languages.

## Consequences

- The main features can be finished properly, including their loading, empty and error states.
- Customers can't set budgets, download statements or see more than one account.
- A real bank integration still has to be built. Because data access sits behind `TransactionSource`, a real bank API can replace the mock source without changing UI components: the UI only sees the GraphQL API.
