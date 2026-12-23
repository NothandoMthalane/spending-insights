"use client";

import { useQuery } from "@apollo/client/react";
import { Suspense, useState, type ReactNode } from "react";
import { AccountBalanceDocument } from "@/__generated__/graphql";
import { BalanceHeader } from "./components/balance-header";
import { MainInsightCard } from "./components/main-insight-card";
import { SpendingFigures } from "./components/spending-figures";
import { TrendCard } from "./components/trend-card";
import { usePeriodSpending } from "./hooks/use-period-spending";
import type { BalanceResult, TrendView } from "./types";
import { buildBalanceState } from "./utils/balance";
import { buildSpendingFiguresState } from "./utils/spending-figures";
import { buildMainInsightState } from "./utils/main-insight";
import { buildTrendState } from "./utils/trend";

function useAccountBalance(): BalanceResult {
  const { data, error, refetch } = useQuery(AccountBalanceDocument);
  return {
    account: data?.me.account,
    error,
    retry: () => void refetch().catch(() => {}),
  };
}

function PeriodSections({
  view,
  onToggleView,
}: {
  view: TrendView;
  onToggleView: () => void;
}) {
  const { insight, summary, trend } = usePeriodSpending();

  return (
    <>
      <MainInsightCard state={buildMainInsightState(insight)} />
      <SpendingFigures state={buildSpendingFiguresState(summary)} />
      <TrendCard
        state={buildTrendState(trend)}
        view={view}
        onToggleView={onToggleView}
      />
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
