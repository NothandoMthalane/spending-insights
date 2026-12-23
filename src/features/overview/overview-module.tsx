"use client";

import { Suspense, type ReactNode } from "react";
import { BalanceHeader } from "./components/balance-header";
import { SpendingFigures } from "./components/spending-figures";
import { useAccountBalance } from "./hooks/use-account-balance";
import { useSpendingSummary } from "./hooks/use-spending-summary";
import { buildBalanceState } from "./utils/balance";
import { buildFiguresState } from "./utils/figures";

// The figures run their own query, so a failure there never blanks the
// balance.
function PeriodSections() {
  const figures = buildFiguresState(useSpendingSummary());

  return <SpendingFigures state={figures} />;
}

// The period control comes from the page, because features can't import the
// layout that owns it.
export function OverviewModule({
  periodControl,
}: {
  periodControl: ReactNode;
}) {
  const balance = buildBalanceState(useAccountBalance());

  return (
    <div className="flex flex-col gap-4 desktop:gap-5">
      <BalanceHeader state={balance} />
      {periodControl}
      {/* Reading the period from the URL needs a Suspense boundary; the
          fallback is the same skeleton, so nothing moves. */}
      <Suspense fallback={<SpendingFigures state={{ status: "loading" }} />}>
        <PeriodSections />
      </Suspense>
    </div>
  );
}
