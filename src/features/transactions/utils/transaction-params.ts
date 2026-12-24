import type {
  TransactionDirection,
  TransactionSort,
  TransactionsQueryVariables,
} from "@/__generated__/graphql";
import { parsePeriodParams } from "@/utils/period-params";
import type { TransactionParams } from "../types";

const PAGE_SIZE = 25;

const DIRECTIONS: { [type: string]: TransactionDirection } = {
  in: "CREDIT",
  out: "DEBIT",
};

const DEFAULT_SORT = "date-desc";

const SORTS: { [sort: string]: TransactionSort } = {
  "date-desc": { field: "DATE", direction: "DESC" },
  "date-asc": { field: "DATE", direction: "ASC" },
  "amount-desc": { field: "AMOUNT", direction: "DESC" },
  "amount-asc": { field: "AMOUNT", direction: "ASC" },
};

type ReadableParams = Pick<URLSearchParams, "get" | "toString">;

export function parseTransactionParams(
  params: ReadableParams,
): TransactionParams {
  const type = params.get("type");
  const sort = params.get("sort");
  return {
    period: parsePeriodParams(params),
    direction:
      type !== null && Object.hasOwn(DIRECTIONS, type)
        ? DIRECTIONS[type]
        : undefined,
    categoryId: params.get("category") || undefined,
    search: params.get("q")?.trim() || undefined,
    sort: sort !== null && Object.hasOwn(SORTS, sort) ? sort : DEFAULT_SORT,
    after: params.get("after") || undefined,
    before: params.get("before") || undefined,
  };
}

export function buildTransactionsVariables({
  period,
  direction,
  categoryId,
  search,
  sort,
  after,
  before,
}: TransactionParams): TransactionsQueryVariables {
  return {
    ...(period ? { period } : {}),
    ...(direction || categoryId || search
      ? {
          filter: {
            ...(direction ? { direction } : {}),
            ...(categoryId ? { categoryId } : {}),
            ...(search ? { search } : {}),
          },
        }
      : {}),
    ...(sort === DEFAULT_SORT ? {} : { sort: SORTS[sort] }),
    ...(before
      ? { last: PAGE_SIZE, before }
      : { first: PAGE_SIZE, ...(after ? { after } : {}) }),
  };
}

export function buildPageHref(
  current: ReadableParams,
  cursor: { after: string } | { before: string },
): string {
  const next = new URLSearchParams(current.toString());
  next.delete("after");
  next.delete("before");
  if ("after" in cursor) next.set("after", cursor.after);
  else next.set("before", cursor.before);
  return `/transactions?${next}`;
}

export function buildFilterHref(
  current: ReadableParams,
  name: string,
  value: string | null,
): string {
  const next = new URLSearchParams(current.toString());
  next.delete("after");
  next.delete("before");
  if (value === null) next.delete(name);
  else next.set(name, value);
  const search = next.toString();
  return search ? `/transactions?${search}` : "/transactions";
}
