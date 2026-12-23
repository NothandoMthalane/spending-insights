# 11. Rule-Based Insights

Status: Accepted (2026-12-24)

## Context

The Overview shows one main insight, such as "You spent R1 240 more than by this point last month, mostly on groceries", and the Insights page shows spending by category and the biggest rises and falls. These statements have to be right every time, add up to the figures shown elsewhere, and be easy to test and explain. The data is a customer's own transactions, on mocked data.

## Options considered

- **Fixed rules on the server, sentences in the UI (chosen):** the server works out typed facts (direction, change, leading category, whether it is the main cause), and the UI turns them into words and formats the money. Every case can be tested, and the same numbers appear on every page.
- **A language model writing the insight:** more varied wording, but it can state numbers that don't add up, it can't be tested for exact answers, and it sends customer data to another service.
- **Sentences built on the server:** one place for the wording, but the API would carry display text, and money formatting would be split between the server and the browser.

## Decision

- Spending is debits. Declined transactions never count, and transfers count as spending, the same as the summary.
- A category's change is its spending in the period minus its spending in the comparison range.
- The main insight gives the total change and the category that moved most in the same direction. It is the main cause when it is at least half of the total change, which the UI reads as "mostly on"; otherwise it reads "led by".
- A total change under 3% of the comparison spending is `SAME` and names no category. When nothing was spent in the comparison range, any spending is a rise, shown as an amount with no percentage.
- With no earlier data, the main insight names the largest category instead. With no spending in the period, there is no main insight and the page shows its empty state.
- The biggest rises and falls are the three largest changes each way.
- Category totals are read eagerly; the comparison is read only when `main`, `biggestRises` or `biggestFalls` is asked for, and only once per request. A failure reading the earlier range fails those fields and leaves the categories working, as in the summary.

## Consequences

- Category totals add up to the summary's total spent, and a test checks it over several periods.
- The rules live in one file, `src/server/spending/insights.ts`, so tuning a threshold is a small change with tests to update.
- The wording is fixed. More varied phrasing would be a UI change, not an API change.
