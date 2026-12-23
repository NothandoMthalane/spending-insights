import type { CategorySpendingQuery } from "@/__generated__/graphql";
import type { PeriodSelection } from "@/utils/period-params";

export type CategorySpending =
  CategorySpendingQuery["spendingInsights"]["categories"][number];

export type CategoryResult = {
  categories?: CategorySpending[];
  period: PeriodSelection | null;
  refreshing: boolean;
  error?: Error;
  retry: () => void;
};

export type CategoryView = "list" | "table";

export type CategoryRow = {
  id: string;
  name: string;
  href: string;
  share: string;
  payments: string;
  paymentCount: number;
  spent: string;
  barPercent: number;
};

export type CategoryState =
  | { status: "loading" }
  | { status: "error"; onRetry: () => void }
  | { status: "bad-period" }
  | { status: "empty" }
  | {
      status: "ready";
      rows: CategoryRow[];
      summary: string;
      refreshing: boolean;
    };
