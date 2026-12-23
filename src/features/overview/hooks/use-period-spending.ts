import { useQuery } from "@apollo/client/react";
import { useSearchParams } from "next/navigation";
import {
  SpendingSummaryDocument,
  SpendingTrendDocument,
} from "@/__generated__/graphql";
import { parsePeriodParams } from "@/utils/period-params";
import type { SummaryResult, TrendResult } from "../types";

export function usePeriodSpending(): {
  summary: SummaryResult;
  trend: TrendResult;
} {
  const selection = parsePeriodParams(useSearchParams());
  const variables = selection ? { period: selection } : {};
  const summary = useQuery(SpendingSummaryDocument, { variables });
  const trend = useQuery(SpendingTrendDocument, { variables });

  return {
    summary: {
      summary: (summary.data ?? summary.previousData)?.spendingSummary,
      refreshing: summary.loading,
      error: summary.error,
      retry: () => void summary.refetch().catch(() => {}),
    },
    trend: {
      trend: (trend.data ?? trend.previousData)?.spendingTrend,
      refreshing: trend.loading,
      error: trend.error,
      retry: () => void trend.refetch().catch(() => {}),
    },
  };
}
