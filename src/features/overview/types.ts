import type {
  AccountBalanceQuery,
  SpendingSummaryQuery,
  SpendingTrendQuery,
} from "@/__generated__/graphql";

export type Account = AccountBalanceQuery["me"]["account"];

export type Summary = SpendingSummaryQuery["spendingSummary"];

export type Trend = SpendingTrendQuery["spendingTrend"];

export type BalanceResult = {
  account?: Account;
  error?: Error;
  retry: () => void;
};

export type SummaryResult = {
  summary?: Summary;
  refreshing: boolean;
  error?: Error;
  retry: () => void;
};

export type TrendResult = {
  trend?: Trend;
  refreshing: boolean;
  error?: Error;
  retry: () => void;
};

export type BalanceState =
  | { status: "loading" }
  | { status: "error"; onRetry: () => void }
  | {
      status: "ready";
      accountName: string;
      availableCents: number;
      currentCents: number;
    };

// A value of null shows a skeleton in its place.
export type Figure = { label: string; value: string | null; income?: boolean };

export type FiguresState =
  | { status: "loading" }
  | { status: "error"; onRetry: () => void }
  | { status: "bad-period" }
  | { status: "empty" }
  | { status: "ready"; figures: Figure[]; refreshing: boolean };

export type TrendView = "chart" | "table";

export type TrendRow = {
  from: string;
  to: string;
  // Short, because the chart's title and dates give the rest.
  axisLabel: string;
  label: string;
  spentCents: number;
};

export type TrendState =
  | { status: "loading" }
  | { status: "error"; onRetry: () => void }
  | { status: "bad-period" }
  | { status: "empty"; title: string }
  | {
      status: "ready";
      title: string;
      // The table's first column heading: Date, Week or Month.
      column: string;
      rows: TrendRow[];
      summary: string;
      refreshing: boolean;
    };
