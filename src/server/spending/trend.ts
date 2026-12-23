import "server-only";
import type {
  DateRange,
  TransactionSource,
} from "@/server/transaction-source/types";
import { addDays, countDays, earlier, lastDayOfMonth } from "@/utils/dates";
import { isSpending, listCountedTransactions } from "./transactions";

export type Granularity = "DAY" | "WEEK" | "MONTH";

export type SpendingPoint = DateRange & { spentCents: number };

export type SpendingTrend = {
  granularity: Granularity;
  points: SpendingPoint[];
};

const MAX_DAILY_DAYS = 31;
const MAX_WEEKLY_DAYS = 92;

function endOfWeek(date: string): string {
  const weekday = new Date(`${date}T00:00:00Z`).getUTCDay();
  return addDays(date, (7 - weekday) % 7);
}

const BUCKET_END: Record<Granularity, (date: string) => string> = {
  DAY: (date) => date,
  WEEK: endOfWeek,
  MONTH: (date) => lastDayOfMonth(date.slice(0, 7)),
};

export function buildTrendBuckets(range: DateRange): {
  granularity: Granularity;
  buckets: DateRange[];
} {
  const days = countDays(range.from, range.to);
  const granularity: Granularity =
    days <= MAX_DAILY_DAYS ? "DAY" : days <= MAX_WEEKLY_DAYS ? "WEEK" : "MONTH";

  const buckets: DateRange[] = [];
  for (let from = range.from; from <= range.to;) {
    const to = earlier(BUCKET_END[granularity](from), range.to);
    buckets.push({ from, to });
    from = addDays(to, 1);
  }
  return { granularity, buckets };
}

export async function getSpendingTrend(
  source: TransactionSource,
  customerId: string,
  range: DateRange,
): Promise<SpendingTrend> {
  const { granularity, buckets } = buildTrendBuckets(range);
  const spending = (
    await listCountedTransactions(source, customerId, range)
  ).filter(isSpending);

  const points = buckets.map((bucket) => ({ ...bucket, spentCents: 0 }));
  for (const transaction of spending) {
    const point = points.find(
      (candidate) =>
        transaction.date >= candidate.from && transaction.date <= candidate.to,
    );
    if (point) point.spentCents += transaction.amountCents;
  }
  return { granularity, points };
}
