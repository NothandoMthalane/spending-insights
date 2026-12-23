import "server-only";
import type {
  DateRange,
  Transaction,
  TransactionDirection,
  TransactionSource,
} from "@/server/transaction-source/types";
import { buildError } from "@/utils/errors";
import {
  isIncome,
  isSpending,
  listTransactionsInRange,
  sumCents,
} from "./transactions";

const DEFAULT_PAGE_SIZE = 25;
const MAX_PAGE_SIZE = 100;

export type TransactionFilter = {
  search?: string;
  categoryId?: string;
  direction?: TransactionDirection;
};

export type TransactionSort = {
  field: "DATE" | "AMOUNT";
  direction: "ASC" | "DESC";
};

export type TransactionPageRequest = {
  first?: number;
  after?: string;
  last?: number;
  before?: string;
};

export type TransactionListOptions = {
  range: DateRange;
  filter?: TransactionFilter;
  sort?: TransactionSort;
  page?: TransactionPageRequest;
};

export type TransactionList = {
  items: Transaction[];
  startCursor: string | null;
  endCursor: string | null;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
  totalCount: number;
  totalSpentCents: number;
  totalIncomeCents: number;
};

const NEWEST_FIRST: TransactionSort = { field: "DATE", direction: "DESC" };

export const encodeCursor = (id: string) =>
  Buffer.from(id).toString("base64url");

const decodeCursor = (cursor: string) =>
  Buffer.from(cursor, "base64url").toString();

function compareBy(sort: TransactionSort) {
  const sign = sort.direction === "ASC" ? 1 : -1;
  return (a: Transaction, b: Transaction) => {
    const difference =
      sort.field === "AMOUNT"
        ? a.amountCents - b.amountCents
        : new Date(a.occurredAt).getTime() - new Date(b.occurredAt).getTime();
    if (difference !== 0) return sign * difference;
    return sign * a.id.localeCompare(b.id);
  };
}

function matches(transaction: Transaction, filter: TransactionFilter) {
  const search = filter.search?.trim().toLowerCase();
  return (
    (!search || transaction.merchant.toLowerCase().includes(search)) &&
    (!filter.categoryId || transaction.categoryId === filter.categoryId) &&
    (!filter.direction || transaction.direction === filter.direction)
  );
}

function readPageSize({ first, last }: TransactionPageRequest) {
  if (first !== undefined && last !== undefined) {
    throw buildError("INVALID_PAGE_SIZE");
  }
  const size = first ?? last ?? DEFAULT_PAGE_SIZE;
  if (!Number.isInteger(size) || size < 1) {
    throw buildError("INVALID_PAGE_SIZE");
  }
  return Math.min(size, MAX_PAGE_SIZE);
}

export async function getTransactionList(
  source: TransactionSource,
  customerId: string,
  {
    range,
    filter = {},
    sort = NEWEST_FIRST,
    page = {},
  }: TransactionListOptions,
): Promise<TransactionList> {
  const size = readPageSize(page);
  const listed = await listTransactionsInRange(source, customerId, range);
  const matched = listed
    .filter((transaction) => matches(transaction, filter))
    .sort(compareBy(sort));

  const indexOfCursor = (cursor: string) => {
    const index = matched.findIndex(
      (transaction) => transaction.id === decodeCursor(cursor),
    );
    if (index === -1) throw buildError("INVALID_CURSOR");
    return index;
  };

  let start = page.after === undefined ? 0 : indexOfCursor(page.after) + 1;
  let end =
    page.before === undefined ? matched.length : indexOfCursor(page.before);
  if (page.last === undefined) {
    end = Math.min(end, start + size);
  } else {
    start = Math.max(start, end - size);
  }

  const items = matched.slice(start, Math.max(start, end));
  const counted = matched.filter(
    (transaction) => transaction.status !== "DECLINED",
  );

  return {
    items,
    startCursor: items.length ? encodeCursor(items[0].id) : null,
    endCursor: items.length ? encodeCursor(items[items.length - 1].id) : null,
    hasNextPage: end < matched.length,
    hasPreviousPage: start > 0,
    totalCount: matched.length,
    totalSpentCents: sumCents(counted.filter(isSpending)),
    totalIncomeCents: sumCents(counted.filter(isIncome)),
  };
}
