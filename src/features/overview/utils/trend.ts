import type { Granularity } from "@/__generated__/graphql";
import {
  formatDate,
  formatDateRange,
  formatMonth,
  formatShortMonth,
  lastDayOfMonth,
} from "@/utils/dates";
import { formatMoneyRounded } from "@/utils/money";

type TrendPoint = { from: string; to: string; spent: { amountCents: number } };

export type TrendRow = {
  from: string;
  to: string;
  // Short, because the chart's title and dates give the rest.
  axisLabel: string;
  label: string;
  spentCents: number;
};

export const TREND_TITLES: Record<Granularity, string> = {
  DAY: "Spending by day",
  WEEK: "Spending by week",
  MONTH: "Spending by month",
};

const day = (date: string) => String(Number(date.slice(8, 10)));

const AXIS_LABEL: Record<Granularity, (from: string) => string> = {
  DAY: day,
  WEEK: (from) => `${day(from)} ${formatShortMonth(from.slice(0, 7))}`,
  MONTH: (from) => formatShortMonth(from.slice(0, 7)),
};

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
  points: TrendPoint[],
): TrendRow[] {
  return points.map(({ from, to, spent }) => ({
    from,
    to,
    axisLabel: AXIS_LABEL[granularity](from),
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
