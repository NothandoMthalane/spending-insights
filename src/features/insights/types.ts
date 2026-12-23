import type {
  CategoryChangeFieldsFragment,
  CategorySpendingQuery,
  SpendingChangesQuery,
} from "@/__generated__/graphql";
import type { PeriodSelection } from "@/utils/period-params";

export type CategorySpending =
  CategorySpendingQuery["spendingInsights"]["categories"][number];

export type CategoryChange = CategoryChangeFieldsFragment;

export type SpendingChangesResult = {
  changes?: SpendingChangesQuery;
  period: PeriodSelection | null;
  refreshing: boolean;
  error?: Error;
  retry: () => void;
};

export type ChangeRow = {
  id: string;
  name: string;
  href: string;
  amounts: string;
  change: string;
  percent: string;
};

export type SpendingChangesState =
  | { status: "loading" }
  | { status: "error"; onRetry: () => void }
  | { status: "bad-period" }
  | { status: "nothing-to-compare" }
  | {
      status: "ready";
      comparedWith: string;
      rises: ChangeRow[];
      falls: ChangeRow[];
      refreshing: boolean;
    };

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
