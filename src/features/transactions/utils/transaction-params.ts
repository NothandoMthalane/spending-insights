import type {
  TransactionDirection,
  TransactionsQueryVariables,
} from "@/__generated__/graphql";
import { parsePeriodParams } from "@/utils/period-params";
import type { TransactionParams } from "../types";

const PAGE_SIZE = 25;

const DIRECTIONS: { [type: string]: TransactionDirection } = {
  in: "CREDIT",
  out: "DEBIT",
};

type ReadableParams = Pick<URLSearchParams, "get" | "toString">;

export function parseTransactionParams(
  params: ReadableParams,
): TransactionParams {
  const type = params.get("type");
  return {
    period: parsePeriodParams(params),
    direction:
      type !== null && Object.hasOwn(DIRECTIONS, type)
        ? DIRECTIONS[type]
        : undefined,
    categoryId: params.get("category") || undefined,
    after: params.get("after") || undefined,
    before: params.get("before") || undefined,
  };
}

export function buildTransactionsVariables({
  period,
  direction,
  categoryId,
  after,
  before,
}: TransactionParams): TransactionsQueryVariables {
  return {
    ...(period ? { period } : {}),
    ...(direction || categoryId
      ? {
          filter: {
            ...(direction ? { direction } : {}),
            ...(categoryId ? { categoryId } : {}),
          },
        }
      : {}),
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
