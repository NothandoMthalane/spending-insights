"use client";

import { useQuery } from "@apollo/client/react";
import { useSearchParams } from "next/navigation";
import { Suspense, useState, type ReactNode } from "react";
import { MainInsightDocument } from "@/__generated__/graphql";
import { parsePeriodParams } from "@/utils/period-params";
import { BalanceHeader } from "./components/balance-header";
import { MainInsightCard } from "./components/main-insight-card";
import { SpendingFigures } from "./components/spending-figures";
import { TrendCard } from "./components/trend-card";
import { useAccountBalance } from "./hooks/use-account-balance";
import { useSpendingSummary } from "./hooks/use-spending-summary";
import { useSpendingTrend } from "./hooks/use-spending-trend";
import type { TrendView } from "./types";
import { buildBalanceState } from "./utils/balance";
import { buildFiguresState } from "./utils/figures";
import { buildInsightState } from "./utils/main-insight";
import { buildTrendState } from "./utils/trend";

function PeriodSections({
  view,
  onToggleView,
}: {
  view: TrendView;
  onToggleView: () => void;
}) {
  const period = parsePeriodParams(useSearchParams());
  const insightQuery = useQuery(MainInsightDocument, {
    variables: period ? { period } : {},
  });
  const insight = buildInsightState({
    insight: insightQuery.data ?? insightQuery.previousData,
    period,
    refreshing: insightQuery.loading,
    error: insightQuery.error,
    retry: () => void insightQuery.refetch().catch(() => {}),
  });
  const figures = buildFiguresState(useSpendingSummary());
  const trend = buildTrendState(useSpendingTrend());

  return (
    <>
      <MainInsightCard state={insight} />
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
            <MainInsightCard state={{ status: "loading" }} />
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
