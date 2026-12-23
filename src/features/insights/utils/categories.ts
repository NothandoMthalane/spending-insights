import { isBadPeriodError } from "@/utils/is-bad-period-error";
import { formatMoneyRounded } from "@/utils/money";
import { buildPeriodSearch, type PeriodSelection } from "@/utils/period-params";
import type { CategoryResult, CategoryRow, CategoryState } from "../types";

const PERCENT = new Intl.NumberFormat("en-ZA", {
  style: "percent",
  maximumFractionDigits: 0,
});

export function formatCategoryShare(sharePercent: number): string {
  if (sharePercent > 0 && sharePercent < 0.5) return "Under 1%";
  return PERCENT.format(sharePercent / 100);
}

const formatPayments = (count: number) =>
  `${count} ${count === 1 ? "payment" : "payments"}`;

export function buildCategoryHref(
  period: PeriodSelection | null,
  categoryId: string,
): string {
  const params = new URLSearchParams(
    buildPeriodSearch(new URLSearchParams(), period),
  );
  params.set("type", "out");
  params.set("category", categoryId);
  return `/transactions?${params}`;
}

export function buildCategoryState({
  categories,
  period,
  refreshing,
  error,
  retry,
}: CategoryResult): CategoryState {
  if (error) {
    return isBadPeriodError(error)
      ? { status: "bad-period" }
      : { status: "error", onRetry: retry };
  }
  if (!categories) return { status: "loading" };
  if (categories.length === 0) return { status: "empty" };

  const largestCents = categories[0].spent.amountCents;
  const rows: CategoryRow[] = categories.map(
    ({ category, spent, sharePercent, paymentCount }) => ({
      id: category.id,
      name: category.name,
      href: buildCategoryHref(period, category.id),
      share: formatCategoryShare(sharePercent),
      payments: formatPayments(paymentCount),
      paymentCount,
      spent: formatMoneyRounded(spent.amountCents),
      barPercent: (spent.amountCents / largestCents) * 100,
    }),
  );
  const totalCents = categories.reduce(
    (sum, { spent }) => sum + spent.amountCents,
    0,
  );
  const payments = categories.reduce(
    (sum, { paymentCount }) => sum + paymentCount,
    0,
  );

  return {
    status: "ready",
    rows,
    summary: `${formatMoneyRounded(totalCents)} across ${formatPayments(payments)}`,
    refreshing,
  };
}
