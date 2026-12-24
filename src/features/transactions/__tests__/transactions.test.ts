import { CombinedGraphQLErrors } from "@apollo/client/errors";
import { describe, expect, it, vi } from "vitest";
import type { TransactionList, TransactionsResult } from "../types";
import { parseTransactionParams } from "../utils/transaction-params";
import { buildTransactionsState } from "../utils/transactions";

const edge = (
  id: string,
  merchant: string,
  occurredAt: string,
  cents: number,
  direction: "DEBIT" | "CREDIT",
  status: "COMPLETED" | "PENDING" | "DECLINED",
  category = { id: "groceries", name: "Groceries" },
): TransactionList["edges"][number] => ({
  cursor: `cursor-${id}`,
  node: {
    id,
    merchant,
    occurredAt,
    amount: { amountCents: cents },
    direction,
    status,
    category,
  },
});

const LIST: TransactionList = {
  totalCount: 60,
  totalSpent: { amountCents: 1234500 },
  totalIncome: { amountCents: 6500000 },
  pageInfo: {
    startCursor: "cursor-t1",
    endCursor: "cursor-t5",
    hasNextPage: true,
    hasPreviousPage: false,
  },
  edges: [
    edge("t1", "Checkers", "2026-12-01T08:15:00Z", 45050, "DEBIT", "PENDING"),
    edge(
      "t2",
      "Acme Payroll",
      "2026-11-30T20:00:00Z",
      6500000,
      "CREDIT",
      "COMPLETED",
      { id: "income", name: "Income" },
    ),
    edge(
      "t3",
      "Woolworths",
      "2026-11-29T10:00:00Z",
      99900,
      "DEBIT",
      "DECLINED",
    ),
    edge(
      "t4",
      "Pick n Pay",
      "2026-11-15T10:00:00Z",
      12000,
      "DEBIT",
      "COMPLETED",
    ),
    edge("t5", "Spar", "2026-10-31T10:00:00Z", 5, "DEBIT", "COMPLETED"),
  ],
};

const result = (overrides: Partial<TransactionsResult> = {}) => ({
  list: LIST,
  params: parseTransactionParams(new URLSearchParams()),
  search: "",
  refreshing: false,
  retry: () => {},
  ...overrides,
});

const ready = (overrides: Partial<TransactionsResult> = {}) => {
  const state = buildTransactionsState(result(overrides));
  if (state.status !== "ready") throw new Error(state.status);
  return state;
};

describe("buildTransactionsState", () => {
  it("is loading before the first answer", () => {
    expect(buildTransactionsState(result({ list: undefined }))).toEqual({
      status: "loading",
    });
  });

  it("offers a retry when the request fails", () => {
    const retry = vi.fn();
    const state = buildTransactionsState(
      result({ error: new Error("Network down"), retry }),
    );
    expect(state).toEqual({ status: "error", onRetry: retry });
  });

  it("asks for another period when the period is outside the data", () => {
    const error = new CombinedGraphQLErrors({
      errors: [{ message: "Bad", extensions: { code: "BAD_USER_INPUT" } }],
    });
    expect(buildTransactionsState(result({ error }))).toEqual({
      status: "bad-period",
    });
  });

  it("is empty when nothing matches", () => {
    const list = { ...LIST, totalCount: 0, edges: [] };
    expect(buildTransactionsState(result({ list }))).toEqual({
      status: "empty",
      clearHref: null,
    });
  });

  it("offers to clear the filters when they match nothing", () => {
    const search = "month=2026-11&type=in&sort=amount-asc&after=x";
    const list = { ...LIST, totalCount: 0, edges: [] };
    const params = parseTransactionParams(new URLSearchParams(search));
    expect(buildTransactionsState(result({ list, params, search }))).toEqual({
      status: "empty",
      clearHref: "/transactions?month=2026-11&sort=amount-asc",
    });
  });

  it("has one group without a heading when sorted by amount", () => {
    const search = "sort=amount-desc";
    const params = parseTransactionParams(new URLSearchParams(search));
    const { groups } = ready({ params, search });
    expect(groups).toHaveLength(1);
    expect(groups[0].heading).toBeNull();
    expect(groups[0].rows.map((row) => row.merchant)).toEqual([
      "Checkers",
      "Acme Payroll",
      "Woolworths",
      "Pick n Pay",
      "Spar",
    ]);
  });

  it("counts every match, not just this page", () => {
    expect(ready().count).toBe("60 transactions");
    expect(ready({ list: { ...LIST, totalCount: 1 } }).count).toBe(
      "1 transaction",
    );
  });

  it("shows money in and money out for all transactions", () => {
    expect(ready().totals).toEqual([
      { label: "Money in", value: "R65\u00A0000", moneyIn: true },
      { label: "Money out", value: "R12\u00A0345", moneyIn: false },
    ]);
  });

  it("shows only money out on the money out tab", () => {
    const params = parseTransactionParams(new URLSearchParams("type=out"));
    expect(ready({ params }).totals).toEqual([
      { label: "Money out", value: "R12\u00A0345", moneyIn: false },
    ]);
  });

  it("shows only money in on the money in tab", () => {
    const params = parseTransactionParams(new URLSearchParams("type=in"));
    expect(ready({ params }).totals).toEqual([
      { label: "Money in", value: "R65\u00A0000", moneyIn: true },
    ]);
  });

  it("groups rows under their month, newest first", () => {
    const { groups } = ready();
    expect(groups.map((group) => group.heading)).toEqual([
      "December 2026",
      "November 2026",
      "October 2026",
    ]);
    expect(groups[1].rows.map((row) => row.merchant)).toEqual([
      "Acme Payroll",
      "Woolworths",
      "Pick n Pay",
    ]);
  });

  it("puts a late-evening payment in the next Johannesburg month", () => {
    const list = {
      ...LIST,
      edges: [
        edge("a", "Late", "2026-11-30T22:30:00Z", 100, "DEBIT", "COMPLETED"),
      ],
    };
    expect(ready({ list }).groups[0].heading).toBe("December 2026");
  });

  it("carries the list's query string to each row's link", () => {
    const search = "month=2026-11&type=out";
    const params = parseTransactionParams(new URLSearchParams(search));
    const [december] = ready({ params, search }).groups;
    expect(december.rows[0].href).toBe(
      "/transactions/t1?from=%2Ftransactions%3Fmonth%3D2026-11%26type%3Dout",
    );
  });

  it("builds a row with its link, date, category and amount", () => {
    const [december, november] = ready().groups;
    expect(december.rows[0]).toEqual({
      id: "t1",
      href: "/transactions/t1",
      merchant: "Checkers",
      categoryId: "groceries",
      categoryName: "Groceries",
      date: "1 Dec 2026",
      amount: "R450.50",
      kind: "money-out",
      pending: true,
    });
    expect(november.rows[0]).toMatchObject({
      amount: "+R65\u00A0000.00",
      kind: "money-in",
      pending: false,
    });
  });

  it("keeps a declined amount out of money out", () => {
    const declined = ready().groups[1].rows[1];
    expect(declined).toMatchObject({
      merchant: "Woolworths",
      amount: "R999.00",
      kind: "declined",
      pending: false,
    });
  });

  it("links the neighbouring pages and keeps the other params", () => {
    const search = "month=2026-11&type=out&after=cursor-old";
    const params = parseTransactionParams(new URLSearchParams(search));
    const list = {
      ...LIST,
      pageInfo: { ...LIST.pageInfo, hasPreviousPage: true },
    };
    expect(ready({ list, params, search }).paging).toEqual({
      previousHref: "/transactions?month=2026-11&type=out&before=cursor-t1",
      nextHref: "/transactions?month=2026-11&type=out&after=cursor-t5",
    });
  });

  it("has no link where there is no page", () => {
    const list = {
      ...LIST,
      pageInfo: { ...LIST.pageInfo, hasNextPage: false },
    };
    expect(ready({ list }).paging).toEqual({
      previousHref: null,
      nextHref: null,
    });
  });

  it("has no paging links while the list is refreshing", () => {
    const list = {
      ...LIST,
      pageInfo: { ...LIST.pageInfo, hasPreviousPage: true },
    };
    expect(ready({ list, refreshing: true }).paging).toEqual({
      previousHref: null,
      nextHref: null,
    });
  });

  it("reports a refresh in progress", () => {
    expect(ready({ refreshing: true }).refreshing).toBe(true);
  });
});
