import type { MainInsightQuery } from "@/__generated__/graphql";
import { formatMonth, lastDayOfMonth } from "@/utils/dates";
import { isBadPeriodError } from "@/utils/is-bad-period-error";
import { formatMoneyRounded } from "@/utils/money";
import { buildPeriodSearch } from "@/utils/period-params";
import type { MainInsightResult, MainInsightState } from "../types";

type Period = MainInsightQuery["period"];
type Main = NonNullable<MainInsightQuery["spendingInsights"]["main"]>;

function formatComparedWith({ month, range, comparisonRange }: Period) {
  if (month && range.to < lastDayOfMonth(month)) {
    return "by this point last month";
  }
  if (month && comparisonRange) {
    return `in ${formatMonth(comparisonRange.from.slice(0, 7))}`;
  }
  return "in the period before";
}

function buildHeadline(main: Main, period: Period) {
  const categoryName = main.category?.name.toLowerCase();
  if (main.direction === null || !main.change) {
    return `You spent the most on ${categoryName}`;
  }
  const comparedWith = formatComparedWith(period);
  if (main.direction === "SAME") {
    return `You spent about the same as ${comparedWith}`;
  }
  const amount = formatMoneyRounded(Math.abs(main.change.amountCents));
  const moreOrLess = main.direction === "UP" ? "more" : "less";
  const cause = main.isMainCause ? "mostly on" : "led by";
  return `You spent ${amount} ${moreOrLess} than ${comparedWith}, ${cause} ${categoryName}`;
}

function buildDetail(main: Main) {
  if (main.direction === null) {
    return "There's no earlier spending to compare this period with.";
  }
  if (!main.category || !main.categoryChange) return null;
  const amount = formatMoneyRounded(Math.abs(main.categoryChange.amountCents));
  const upOrDown = main.direction === "UP" ? "up" : "down";
  return `${main.category.name} went ${upOrDown} by ${amount}.`;
}

export function buildMainInsightState({
  insight,
  period,
  refreshing,
  error,
  retry,
}: MainInsightResult): MainInsightState {
  if (error) {
    return isBadPeriodError(error)
      ? { status: "bad-period" }
      : { status: "error", onRetry: retry };
  }
  if (!insight) return { status: "loading" };
  const main = insight.spendingInsights.main;
  if (!main) return { status: "empty" };
  return {
    status: "ready",
    direction: main.direction,
    headline: buildHeadline(main, insight.period),
    detail: buildDetail(main),
    href: `/insights${buildPeriodSearch(new URLSearchParams(), period)}`,
    refreshing,
  };
}
