# 9. Calendar Periods

Status: Accepted (2026-12-21)

## Context

Every page shows spending for a period and compares it with an earlier one. The rules have to give the same answer on the server, in every widget and on every day of the month. That includes month ends, leap years and customers whose data starts recently. The customer is in South Africa, while the server may run in UTC.

## Options considered

- **Calendar periods in Johannesburg, worked out on the server (chosen):** periods are calendar months or full-month blocks, in the customer's time zone. One function, `resolvePeriod`, decides the range and the comparison, and the API returns both.
- **Rolling windows (the last 30 or 90 days):** simpler maths, but they don't match a bank statement, and "last 30 days" moves every day.
- **Working periods out in the browser:** the browser's time zone and clock may differ from the server's, and each widget could disagree.

## Decision

- All dates are calendar dates (`YYYY-MM-DD`) in `Africa/Johannesburg`. Both ends of a range are included.
- **The current month** runs from the 1st to today. It is compared with the same days last month, or the whole of last month if it is shorter (31 March is compared with 1–28 February).
- **A past month** is compared with the full month before it.
- **The last 3 or 12 months** are the full months before this one, compared with the same number of full months before those. The current, partial month is left out, so the comparison is like for like.
- **A custom range** is compared with the same number of days just before it.
- **The default** is the current month from the 8th. Up to the 7th it is last month, because a new month has too little to show.
- A range partly outside the data is trimmed to it, and a trimmed month is compared on the same days. A range entirely outside the data returns `BAD_USER_INPUT`. A comparison that starts before the data returns no comparison, and the page says there is no earlier data.
- The server works out "today" once per request, so every field in a response uses the same date.
- **Trend buckets** follow the period's length: daily up to 31 days, weekly (Monday to Sunday) up to 92 days, and calendar months beyond that. The first and last buckets are cut to the period's edges, empty buckets show zero, and the points add up to the period's total.

## Consequences

- The UI never computes periods. It sends a month, preset or custom range, and shows the `range` and `comparisonRange` it gets back.
- Moving to another time zone or region means changing one constant in `utils/dates`.
- Comparing a partial month with the same days last month can still mislead when spending is lumpy, for example rent on the 1st. The page shows both date ranges so the comparison is clear.
