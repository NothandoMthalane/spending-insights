import { useQuery } from "@apollo/client/react";
import { SpendingSummaryDocument } from "@/__generated__/graphql";
import { usePeriodVariables } from "./use-period-variables";
import type { SummaryResult } from "../types";

export function useSpendingSummary(): SummaryResult {
  const { data, previousData, loading, error, refetch } = useQuery(
    SpendingSummaryDocument,
    { variables: usePeriodVariables() },
  );
  return {
    summary: (data ?? previousData)?.spendingSummary,
    refreshing: loading,
    error,
    retry: () => void refetch().catch(() => {}),
  };
}
