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
    // Keeps the last period's figures on screen while the next one loads,
    // rather than flashing back to the skeleton.
    summary: (data ?? previousData)?.spendingSummary,
    refreshing: loading,
    error,
    // A failed retry shows through `error`, so the rejection is not rethrown.
    retry: () => void refetch().catch(() => {}),
  };
}
