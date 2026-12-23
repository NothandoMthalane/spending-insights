import { useQuery } from "@apollo/client/react";
import { useSearchParams } from "next/navigation";
import {
  MainInsightDocument,
  SpendingSummaryDocument,
  SpendingTrendDocument,
} from "@/__generated__/graphql";
import { parsePeriodParams } from "@/utils/period-params";
import type {
  MainInsightResult,
  SpendingSummaryResult,
  TrendResult,
} from "../types";

export function usePeriodSpending(): {
  insight: MainInsightResult;
  summary: SpendingSummaryResult;
  trend: TrendResult;
} {
  const selection = parsePeriodParams(useSearchParams());
  const variables = selection ? { period: selection } : {};
  const insight = useQuery(MainInsightDocument, { variables });
  const summary = useQuery(SpendingSummaryDocument, { variables });
  const trend = useQuery(SpendingTrendDocument, { variables });

  return {
    insight: {
      insight: insight.data ?? insight.previousData,
      period: selection,
      refreshing: insight.loading,
      error: insight.error,
      retry: () => void insight.refetch().catch(() => {}),
    },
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
