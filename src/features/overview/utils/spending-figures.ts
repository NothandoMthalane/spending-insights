import { formatMoneyRounded } from "@/utils/money";
import type {
  SpendingFigure,
  SpendingFiguresState,
  SpendingSummary,
  SpendingSummaryResult,
} from "../types";
import { isBadPeriodError } from "@/utils/is-bad-period-error";

export function buildSpendingFigures(
  summary?: SpendingSummary,
): SpendingFigure[] {
  return [
    {
      label: "Money in",
      value: summary
        ? formatMoneyRounded(summary.totalIncome.amountCents)
        : null,
      income: true,
    },
    {
      label: "Money out",
      value: summary
        ? formatMoneyRounded(summary.totalSpent.amountCents)
        : null,
    },
    {
      label: "Average per day",
      value: summary
        ? formatMoneyRounded(summary.averageDailySpend.amountCents)
        : null,
    },
    {
      label: "Payments",
      value: summary ? String(summary.paymentCount) : null,
    },
  ];
}

export function buildSpendingFiguresState({
  summary,
  refreshing,
  error,
  retry,
}: SpendingSummaryResult): SpendingFiguresState {
  if (error) {
    return isBadPeriodError(error)
      ? { status: "bad-period" }
      : { status: "error", onRetry: retry };
  }
  if (!summary) return { status: "loading" };
  if (summary.paymentCount === 0 && summary.totalIncome.amountCents === 0) {
    return { status: "empty" };
  }
  return {
    status: "ready",
    figures: buildSpendingFigures(summary),
    refreshing,
  };
}
