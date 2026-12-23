import type { Granularity } from "@/__generated__/graphql";
import {
  formatDate,
  formatDateRange,
  formatMonth,
  formatShortMonth,
  lastDayOfMonth,
} from "@/utils/dates";
import { formatMoneyRounded } from "@/utils/money";
import type { Trend, TrendResult, TrendRow, TrendState } from "../types";
import { isBadPeriodError } from "./is-bad-period-error";

export const TREND_TITLES = {
  DAY: "Spending by day",
  WEEK: "Spending by week",
  MONTH: "Spending by month",
};

const COLUMNS = { DAY: "Date", WEEK: "Week", MONTH: "Month" };

const day = (date: string) => String(Number(date.slice(8, 10)));

function formatAxisLabel(granularity: Granularity, from: string) {
  if (granularity === "DAY") return day(from);
  const month = formatShortMonth(from.slice(0, 7));
  return granularity === "WEEK" ? `${day(from)} ${month}` : month;
}

// The first and last buckets can be cut to the period's edges, so a month
// is named only when the bucket covers all of it.
function formatBucket(granularity: Granularity, from: string, to: string) {
  if (granularity === "DAY") return formatDate(from);
  const month = from.slice(0, 7);
  const wholeMonth =
    granularity === "MONTH" &&
    from === `${month}-01` &&
    to === lastDayOfMonth(month);
  return wholeMonth ? formatMonth(month) : formatDateRange(from, to);
}

export function buildTrendRows(
  granularity: Granularity,
  points: Trend["points"],
): TrendRow[] {
  return points.map(({ from, to, spent }) => ({
    from,
    to,
    axisLabel: formatAxisLabel(granularity, from),
    label: formatBucket(granularity, from, to),
    spentCents: spent.amountCents,
  }));
}

// What a screen reader hears for the chart; the table view has every point.
export function buildTrendSummary(
  granularity: Granularity,
  rows: TrendRow[],
): string {
  const dates = formatDateRange(rows[0].from, rows[rows.length - 1].to);
  const highest = rows.reduce((top, row) =>
    row.spentCents > top.spentCents ? row : top,
  );
  return `${TREND_TITLES[granularity]}, ${dates}. Highest: ${highest.label}, ${formatMoneyRounded(highest.spentCents)}.`;
}

export function buildTrendState({
  trend,
  refreshing,
  error,
  retry,
}: TrendResult): TrendState {
  if (error) {
    return isBadPeriodError(error)
      ? { status: "bad-period" }
      : { status: "error", onRetry: retry };
  }
  if (!trend) return { status: "loading" };
  const { granularity } = trend;
  const title = TREND_TITLES[granularity];
  const rows = buildTrendRows(granularity, trend.points);
  if (rows.every((row) => row.spentCents === 0)) {
    return { status: "empty", title };
  }
  return {
    status: "ready",
    title,
    column: COLUMNS[granularity],
    rows,
    summary: buildTrendSummary(granularity, rows),
    refreshing,
  };
}
