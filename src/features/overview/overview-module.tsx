"use client";

import { Suspense, useState, type ReactNode } from "react";
import { BalanceHeader } from "./components/balance-header";
import { SpendingFigures } from "./components/spending-figures";
import {
  TrendCard,
  type TrendState,
  type TrendView,
} from "./components/trend-card";
import { useAccountBalance } from "./hooks/use-account-balance";
import { useSpendingSummary } from "./hooks/use-spending-summary";
import { useSpendingTrend } from "./hooks/use-spending-trend";
import { buildBalanceState } from "./utils/balance";
import { buildFiguresState } from "./utils/figures";
import { isBadPeriodError } from "./utils/is-bad-period-error";
import { buildTrendRows, buildTrendSummary } from "./utils/trend";

function pickTrendState({
  trend,
  refreshing,
  error,
  retry,
}: ReturnType<typeof useSpendingTrend>): TrendState {
  if (error) {
    return isBadPeriodError(error)
      ? { status: "bad-period" }
      : { status: "error", onRetry: retry };
  }
  if (!trend) return { status: "loading" };
  const { granularity } = trend;
  const rows = buildTrendRows(granularity, trend.points);
  if (rows.every((row) => row.spentCents === 0)) {
    return { status: "empty", granularity };
  }
  return {
    status: "ready",
    granularity,
    rows,
    summary: buildTrendSummary(granularity, rows),
    refreshing,
  };
}

// The figures and the trend each run their own query, so one failing never
// blanks the other.
function PeriodSections({
  view,
  onToggleView,
}: {
  view: TrendView;
  onToggleView: () => void;
}) {
  const figures = buildFiguresState(useSpendingSummary());
  const trend = pickTrendState(useSpendingTrend());

  return (
    <>
      <SpendingFigures state={figures} />
      <TrendCard state={trend} view={view} onToggleView={onToggleView} />
    </>
  );
}

// The period control comes from the page, because features can't import the
// layout that owns it.
export function OverviewModule({
  periodControl,
}: {
  periodControl: ReactNode;
}) {
  const balance = buildBalanceState(useAccountBalance());
  const [view, setView] = useState<TrendView>("chart");
  const toggleView = () => setView(view === "chart" ? "table" : "chart");

  return (
    <div className="flex flex-col gap-4 desktop:gap-5">
      <BalanceHeader state={balance} />
      {periodControl}
      {/* Reading the period from the URL needs a Suspense boundary; the
          fallback is the same skeletons, so nothing moves. */}
      <Suspense
        fallback={
          <>
            <SpendingFigures state={{ status: "loading" }} />
            <TrendCard
              state={{ status: "loading" }}
              view={view}
              onToggleView={toggleView}
            />
          </>
        }
      >
        <PeriodSections view={view} onToggleView={toggleView} />
      </Suspense>
    </div>
  );
}
