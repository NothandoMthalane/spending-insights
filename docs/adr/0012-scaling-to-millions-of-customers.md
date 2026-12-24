# 12. Scaling to millions of customers

Status: Accepted (2026-12-24)

## Context

The app serves a handful of mock customers from memory, and that is why its design is simple. Every request reads a customer's transactions for a range, page by page, and works out the periods, totals, trend, insights, search, filters and sorting in the spending service, each time. There is no server cache, no database of its own and no monitoring beyond a JSON log line per GraphQL request and a health endpoint.

This record says what would have to change if the same product served millions of customers with real bank data. It is a plan, not work in this version, and it names no figures, because none have been measured.

## What would not scale

- **Totals are worked out on every request.** The service walks every page of a range (100 transactions at a time) to add up a month, and a 12-month range walks twelve months. With a real bank API, each page is a network call, so the cost grows with the customer's history and with the number of people loading a page.
- **Search, filters and sorting run in the service on the full range.** Showing page two of a filtered list reads and filters the whole range first.
- **Nothing is remembered between requests.** The same customer opening Overview, Insights and Transactions pays for the same reads three times.
- **We would find out about a problem from a user.** There is no alerting, error tracking or timing data.

## Options considered

Totals and comparisons:

- **Work them out ahead of time (chosen):** when a transaction arrives or changes, update stored monthly totals per customer and category. A month's summary, category breakdown and comparison become a handful of reads instead of a walk over every transaction. The cost is a pipeline that must be correct and repeatable, and a way to rebuild the totals from the transactions when it isn't.
- **Keep working them out on request, and cache the results:** the least change, but the first request after a change is as slow as today, and one customer's cache entry has to be invalidated whenever their data changes.

Paging, search and filters:

- **Do them at the source (chosen):** the data store answers "this customer, this range, this category, this text, sorted this way, from this cursor" and returns one page and a total count. The service stops reading whole ranges for the transactions list. The cost is an index for each filter and sort the product offers, and a cursor that carries the sort key instead of only the last ID. This reverses the choice made for the mock source in [ADR 6](0006-transaction-source-interface.md), where the mock has one order and the service does the rest.
- **Keep doing them in the service:** fine while a month holds dozens of payments, but the work grows with the history a customer has.

Caching:

- **Cache per customer and period, with a short life, in a shared store (chosen):** the same numbers are reused between pages and between a customer's tabs. Past months never change, so they can live longer than the current month. The cost is the risk of showing one customer another's data, so every key includes the customer ID taken from the verified session, and responses stay `no-store` at the browser and CDN.
- **No cache:** keeps the guarantee that every number is current and that data cannot cross between customers, but it relies on the source answering quickly for every request.

Monitoring:

- **Measure it first (chosen):** error tracking for the browser and the server, and timing for each GraphQL operation and each call to the source, with the request ID already in the logs tying them together. Alerts are set from what the measurements show normal to be, then reviewed.
- **Add alerts with guessed thresholds:** a quick setup, but thresholds invented before there are measurements either never fire or always fire.

## Decision

If the app is taken to real customers at that scale:

- Monthly totals per customer and category are kept ahead of time and rebuilt from the transactions on demand. The rules in `src/server/spending/` stay the single place that decides what counts as spending, and the stored totals are tested against the on-request calculation, as today's consistency tests do.
- The transaction source offers search, filters, sorting, counts and totals for a range, and paging uses a cursor that includes the sort key. The service stops walking whole ranges to list transactions.
- Results are cached per customer and period for a short time in a shared store, with the customer ID from the session in every key. Past months can be kept longer than the current one.
- Error tracking, operation timings and source timings are added before any alert, and the alerts come from observed behaviour. The runbook gains the alert list and response targets at that point, not before.
- The browser keeps loading each section on its own, so a slow total never blocks the rest of the page.

## Consequences

- The `TransactionSource` interface and the spending service both change, but the GraphQL schema and the UI do not, which is the reason for the layers.
- Stored totals are a second copy of the truth that can drift from the transactions, so they need a rebuild path and a consistency check in CI.
- A shared cache adds a dependency to run and to secure, and a wrong key would be a privacy problem, not a stale number.
- Until this is done, the app is suited to the mock data it ships with. The runbook's slow-pages procedure is where a first sign of this limit would show.
