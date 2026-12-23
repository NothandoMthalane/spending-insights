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
    trend: (data ?? previousData)?.spendingTrend,
    refreshing: loading,
    error,
    retry: () => void refetch().catch(() => {}),
  };
}
