"use client";

import { Suspense, type ReactNode } from "react";
import { BalanceHeader, type BalanceState } from "./components/balance-header";
import {
  SpendingFigures,
  type FiguresState,
} from "./components/spending-figures";
import { useAccountBalance } from "./hooks/use-account-balance";
import { useSpendingSummary } from "./hooks/use-spending-summary";
import { isBadPeriodError } from "./utils/is-bad-period-error";

function pickBalanceState({
  account,
  error,
  retry,
}: ReturnType<typeof useAccountBalance>): BalanceState {
  if (error) return { status: "error", onRetry: retry };
  if (!account) return { status: "loading" };
  return {
    status: "ready",
    accountName: account.name,
    availableCents: account.availableBalance.amountCents,
    currentCents: account.currentBalance.amountCents,
  };
}

function pickFiguresState({
  summary,
  refreshing,
  error,
  retry,
}: ReturnType<typeof useSpendingSummary>): FiguresState {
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
    refreshing,
    figures: {
      incomeCents: summary.totalIncome.amountCents,
      spentCents: summary.totalSpent.amountCents,
      averageDailyCents: summary.averageDailySpend.amountCents,
      paymentCount: summary.paymentCount,
    },
  };
}

// The figures run their own query, so a failure there never blanks the
// balance.
function PeriodSections() {
  const figures = pickFiguresState(useSpendingSummary());

  return <SpendingFigures state={figures} />;
}

// The period control comes from the page, because features can't import the
// layout that owns it.
export function OverviewModule({
  periodControl,
}: {
  periodControl: ReactNode;
}) {
  const balance = pickBalanceState(useAccountBalance());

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
