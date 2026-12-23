import { formatMoneyRounded } from "@/utils/money";
import type { Figure, FiguresState, Summary, SummaryResult } from "../types";
import { isBadPeriodError } from "./is-bad-period-error";

// With no summary yet, every value is null, so the cards show skeletons
// under their labels.
export function buildFigures(summary?: Summary): Figure[] {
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

export function buildFiguresState({
  summary,
  refreshing,
  error,
  retry,
}: SummaryResult): FiguresState {
  if (error) {
    return isBadPeriodError(error)
      ? { status: "bad-period" }
      : { status: "error", onRetry: retry };
  }
  if (!summary) return { status: "loading" };
  if (summary.paymentCount === 0 && summary.totalIncome.amountCents === 0) {
    return { status: "empty" };
  }
  return { status: "ready", figures: buildFigures(summary), refreshing };
}
