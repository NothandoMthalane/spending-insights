import type {
  TransactionDetailsQuery,
  TransactionDirection,
  TransactionCategoriesQuery,
  TransactionsQuery,
} from "@/__generated__/graphql";
import type { PeriodSelection } from "@/utils/period-params";

export type TransactionList = TransactionsQuery["transactions"];

export type TransactionParams = {
  period: PeriodSelection | null;
  direction?: TransactionDirection;
  categoryId?: string;
  search?: string;
  sort: string;
  after?: string;
  before?: string;
};

export type TransactionCategory =
  TransactionCategoriesQuery["categories"][number];

export type TransactionsResult = {
  list?: TransactionList;
  params: TransactionParams;
  search: string;
  refreshing: boolean;
  error?: Error;
  retry: () => void;
};

export type TransactionKind = "money-in" | "money-out" | "declined";

export type TransactionRow = {
  id: string;
  href: string;
  merchant: string;
  categoryId: string;
  categoryName: string;
  date: string;
  amount: string;
  kind: TransactionKind;
  pending: boolean;
};

export type TransactionGroup = {
  id: string;
  heading: string | null;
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

export type TransactionTab = {
  label: string;
  href: string;
  current: boolean;
};

export type TransactionSelect = {
  selectedHref: string;
  options: { label: string; href: string }[];
};

export type TransactionControls = {
  tabs: TransactionTab[];
  category: TransactionSelect;
  sort: TransactionSelect;
};

export type TransactionsState =
  | { status: "loading" }
  | { status: "error"; onRetry: () => void }
  | { status: "bad-period" }
  | { status: "empty"; clearHref: string | null }
  | {
      status: "ready";
      count: string;
      totals: TransactionTotal[];
      groups: TransactionGroup[];
      paging: TransactionPaging;
      refreshing: boolean;
    };

export type TransactionDetailsResult = {
  transaction?: TransactionDetailsQuery["transaction"];
  error?: Error;
  retry: () => void;
};

export type TransactionDetails = {
  merchant: string;
  categoryId: string;
  categoryName: string;
  amount: string;
  kind: TransactionKind;
  pending: boolean;
  fields: { label: string; value: string }[];
  postingNote: string | null;
};

export type TransactionDetailsState =
  | { status: "loading" }
  | { status: "error"; onRetry: () => void }
  | { status: "not-found" }
  | { status: "ready"; details: TransactionDetails };
