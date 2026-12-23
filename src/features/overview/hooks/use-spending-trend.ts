import { useQuery } from "@apollo/client/react";
import { SpendingTrendDocument } from "@/__generated__/graphql";
import type { TrendResult } from "../types";
import { usePeriodVariables } from "./use-period-variables";

export function useSpendingTrend(): TrendResult {
  const { data, previousData, loading, error, refetch } = useQuery(
    SpendingTrendDocument,
    { variables: usePeriodVariables() },
  );
  return {
    // Keeps the last period's chart on screen while the next one loads.
    trend: (data ?? previousData)?.spendingTrend,
    refreshing: loading,
    error,
    // A failed retry shows through `error`, so the rejection is not rethrown.
    retry: () => void refetch().catch(() => {}),
  };
}
