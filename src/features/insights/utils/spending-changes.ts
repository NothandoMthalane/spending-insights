import { formatDateRange } from "@/utils/dates";
import { isBadPeriodError } from "@/utils/is-bad-period-error";
import { formatMoneyRounded } from "@/utils/money";
import type { PeriodSelection } from "@/utils/period-params";
import type {
  CategoryChange,
  ChangeRow,
  SpendingChangesResult,
  SpendingChangesState,
} from "../types";
import { buildCategoryHref } from "./categories";

const PERCENT = new Intl.NumberFormat("en-ZA", {
  style: "percent",
  maximumFractionDigits: 0,
});

function formatChangePercent(changePercent: number | null): string {
  if (changePercent === null) return "new this period";
  const words = changePercent > 0 ? "up" : "down";
  return `${words} ${PERCENT.format(Math.abs(changePercent) / 100)}`;
}

const formatSignedMoney = (amountCents: number) =>
  `${amountCents > 0 ? "+" : ""}${formatMoneyRounded(amountCents)}`;

function buildChangeRows(
  changes: CategoryChange[],
  period: PeriodSelection | null,
): ChangeRow[] {
  return changes.map(
    ({ category, spent, previousSpent, change, changePercent }) => ({
      id: category.id,
      name: category.name,
      href: buildCategoryHref(period, category.id),
      amounts: `${formatMoneyRounded(previousSpent.amountCents)} → ${formatMoneyRounded(spent.amountCents)}`,
      change: formatSignedMoney(change.amountCents),
      percent: formatChangePercent(changePercent),
    }),
  );
}

export function buildSpendingChangesState({
  changes,
  period,
  refreshing,
  error,
  retry,
}: SpendingChangesResult): SpendingChangesState {
  if (error) {
    return isBadPeriodError(error)
      ? { status: "bad-period" }
      : { status: "error", onRetry: retry };
  }
  if (!changes) return { status: "loading" };

  const { comparisonRange } = changes.period;
  const { biggestRises, biggestFalls } = changes.spendingInsights;
  if (!comparisonRange || !biggestRises || !biggestFalls) {
    return { status: "nothing-to-compare" };
  }

  return {
    status: "ready",
    comparedWith: `Compared with ${formatDateRange(comparisonRange.from, comparisonRange.to)}`,
    rises: buildChangeRows(biggestRises, period),
    falls: buildChangeRows(biggestFalls, period),
    refreshing,
  };
}
