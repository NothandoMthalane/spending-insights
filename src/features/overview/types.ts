import type {
  AccountBalanceQuery,
  ChangeDirection,
  MainInsightQuery,
  SpendingSummaryQuery,
  SpendingTrendQuery,
} from "@/__generated__/graphql";
import type { PeriodSelection } from "@/utils/period-params";

export type Account = AccountBalanceQuery["me"]["account"];

export type SpendingSummary = SpendingSummaryQuery["spendingSummary"];

export type Trend = SpendingTrendQuery["spendingTrend"];

export type BalanceResult = {
  account?: Account;
  error?: Error;
  retry: () => void;
};

export type SpendingSummaryResult = {
  summary?: SpendingSummary;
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

export type SpendingFigure = {
  label: string;
  value: string | null;
  income?: boolean;
};

export type SpendingFiguresState =
  | { status: "loading" }
  | { status: "error"; onRetry: () => void }
  | { status: "bad-period" }
  | { status: "empty" }
  | { status: "ready"; figures: SpendingFigure[]; refreshing: boolean };

export type TrendView = "chart" | "table";

export type TrendRow = {
  from: string;
  to: string;
  axisLabel: string;
  label: string;
  spentCents: number;
  highest: boolean;
};

export type TrendState =
  | { status: "loading" }
  | { status: "error"; onRetry: () => void }
  | { status: "bad-period" }
  | { status: "empty"; title: string }
  | {
      status: "ready";
      title: string;
      column: string;
      rows: TrendRow[];
      summary: string;
      refreshing: boolean;
    };

export type MainInsightResult = {
  insight?: MainInsightQuery;
  period: PeriodSelection | null;
  refreshing: boolean;
  error?: Error;
  retry: () => void;
};

export type MainInsightState =
  | { status: "loading" }
  | { status: "error"; onRetry: () => void }
  | { status: "bad-period" }
  | { status: "empty" }
  | {
      status: "ready";
      direction: ChangeDirection | null;
      headline: string;
      detail: string | null;
      href: string;
      refreshing: boolean;
    };
