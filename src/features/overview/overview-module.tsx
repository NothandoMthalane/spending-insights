"use client";

import { Suspense, useState, type ReactNode } from "react";
import { BalanceHeader } from "./components/balance-header";
import { SpendingFigures } from "./components/spending-figures";
import { TrendCard } from "./components/trend-card";
import { useAccountBalance } from "./hooks/use-account-balance";
import { useSpendingSummary } from "./hooks/use-spending-summary";
import { useSpendingTrend } from "./hooks/use-spending-trend";
import type { TrendView } from "./types";
import { buildBalanceState } from "./utils/balance";
import { buildFiguresState } from "./utils/figures";
import { buildTrendState } from "./utils/trend";

function PeriodSections({
  view,
  onToggleView,
}: {
  view: TrendView;
  onToggleView: () => void;
}) {
  const figures = buildFiguresState(useSpendingSummary());
  const trend = buildTrendState(useSpendingTrend());

  return (
    <>
      <SpendingFigures state={figures} />
      <TrendCard state={trend} view={view} onToggleView={onToggleView} />
    </>
  );
}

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
