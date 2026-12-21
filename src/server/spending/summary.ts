import "server-only";
import type { TransactionSource } from "@/server/transaction-source/types";
import { countDays } from "@/utils/dates";
import type { ResolvedPeriod } from "./periods";
import {
  isIncome,
  isSpending,
  listCountedTransactions,
  sumCents,
} from "./transactions";

export type SpendingComparison = {
  previousTotalCents: number;
  // Positive when spending rose.
  changeCents: number;
  // Null when nothing was spent in the comparison range.
  changePercent: number | null;
};

export type SpendingSummary = {
  totalSpentCents: number;
  totalIncomeCents: number;
  averageDailySpendCents: number;
  paymentCount: number;
  // Null when there is no earlier data. Read only when called, and only once,
  // so a failure reading the earlier range leaves the other figures working.
  comparison: () => Promise<SpendingComparison | null>;
};

export async function getSpendingSummary(
  source: TransactionSource,
  customerId: string,
  period: ResolvedPeriod,
): Promise<SpendingSummary> {
  const counted = await listCountedTransactions(
    source,
    customerId,
    period.range,
  );
  const spending = counted.filter(isSpending);
  const totalSpentCents = sumCents(spending);
  const { comparisonRange } = period;

  let comparison: Promise<SpendingComparison | null> | undefined;
  async function compare(): Promise<SpendingComparison | null> {
    if (!comparisonRange) return null;
    const earlier = await listCountedTransactions(
      source,
      customerId,
      comparisonRange,
    );
    const previousTotalCents = sumCents(earlier.filter(isSpending));
    const changeCents = totalSpentCents - previousTotalCents;
    return {
      previousTotalCents,
      changeCents,
      // Left unrounded: the UI rounds it for display, and rules that compare
      // it with a threshold use the exact value.
      changePercent:
        previousTotalCents === 0
          ? null
          : (changeCents / previousTotalCents) * 100,
    };
  }

  return {
    totalSpentCents,
    totalIncomeCents: sumCents(counted.filter(isIncome)),
    // Every day in the range counts, including days with no spending.
    // Rounded to the nearest cent, half up, so money stays whole cents.
    averageDailySpendCents: Math.round(
      totalSpentCents / countDays(period.range.from, period.range.to),
    ),
    paymentCount: spending.length,
    comparison: () => (comparison ??= compare()),
  };
}
