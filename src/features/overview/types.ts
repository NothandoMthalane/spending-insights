import type {
  AccountBalanceQuery,
  SpendingSummaryQuery,
} from "@/__generated__/graphql";

export type Account = AccountBalanceQuery["me"]["account"];

export type Summary = SpendingSummaryQuery["spendingSummary"];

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
