import type {
  TransactionDirection,
  TransactionsQuery,
} from "@/__generated__/graphql";
import type { PeriodSelection } from "@/utils/period-params";

export type TransactionList = TransactionsQuery["transactions"];

export type TransactionParams = {
  period: PeriodSelection | null;
  direction?: TransactionDirection;
  categoryId?: string;
  after?: string;
  before?: string;
};

export type TransactionsResult = {
  list?: TransactionList;
  params: TransactionParams;
  search: string;
  refreshing: boolean;
  error?: Error;
  retry: () => void;
};

export type TransactionRow = {
  id: string;
  href: string;
  merchant: string;
  categoryId: string;
  categoryName: string;
  date: string;
  amount: string;
  kind: "money-in" | "money-out" | "declined";
  pending: boolean;
};

export type TransactionGroup = {
  id: string;
  heading: string;
  rows: TransactionRow[];
};

export type TransactionTotal = {
  label: string;
  value: string;
  moneyIn: boolean;
};

export type TransactionPaging = {
  previousHref: string | null;
  nextHref: string | null;
};

export type TransactionsState =
  | { status: "loading" }
  | { status: "error"; onRetry: () => void }
  | { status: "bad-period" }
  | { status: "empty" }
  | {
      status: "ready";
      count: string;
      totals: TransactionTotal[];
      groups: TransactionGroup[];
      paging: TransactionPaging;
      refreshing: boolean;
    };
