import { MockedProvider } from "@apollo/client/testing/react";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { GraphQLError } from "graphql";
import { describe, expect, it, vi } from "vitest";
import {
  TransactionsDocument,
  type TransactionsQueryVariables,
} from "@/__generated__/graphql";
import { TransactionsModule } from "../transactions-module";

const { searchParams } = vi.hoisted(() => ({
  searchParams: { current: new URLSearchParams() },
}));
vi.mock("next/navigation", () => ({
  useSearchParams: () => searchParams.current,
}));

type Row = [
  id: string,
  merchant: string,
  occurredAt: string,
  cents: number,
  direction: "DEBIT" | "CREDIT",
  status: "COMPLETED" | "PENDING" | "DECLINED",
];

const ROWS: Row[] = [
  ["t1", "Checkers", "2026-12-02T08:00:00Z", 45050, "DEBIT", "PENDING"],
  [
    "t2",
    "Acme Payroll",
    "2026-11-28T08:00:00Z",
    6500000,
    "CREDIT",
    "COMPLETED",
  ],
  ["t3", "Woolworths", "2026-11-20T08:00:00Z", 99900, "DEBIT", "DECLINED"],
];

function listData(rows: Row[], hasNextPage = true, hasPreviousPage = false) {
  return {
    transactions: {
      __typename: "TransactionConnection",
      totalCount: rows.length === 0 ? 0 : 60,
      totalSpent: { __typename: "Money", amountCents: 1234500 },
      totalIncome: { __typename: "Money", amountCents: 6500000 },
      pageInfo: {
        __typename: "PageInfo",
        startCursor: rows.length ? `c-${rows[0][0]}` : null,
        endCursor: rows.length ? `c-${rows.at(-1)![0]}` : null,
        hasNextPage,
        hasPreviousPage,
      },
      edges: rows.map(
        ([id, merchant, occurredAt, cents, direction, status]) => ({
          __typename: "TransactionEdge",
          cursor: `c-${id}`,
          node: {
            __typename: "Transaction",
            id,
            merchant,
            occurredAt,
            amount: { __typename: "Money", amountCents: cents },
            direction,
            status,
            category: {
              __typename: "Category",
              id: direction === "CREDIT" ? "income" : "groceries",
              name: direction === "CREDIT" ? "Income" : "Groceries",
            },
          },
        }),
      ),
    },
  };
}

function listMock(
  variables: TransactionsQueryVariables,
  result: ReturnType<typeof listData> | { code: string },
) {
  const request = { query: TransactionsDocument, variables };
  if ("code" in result) {
    return {
      request,
      result: {
        errors: [
          new GraphQLError("Failed", { extensions: { code: result.code } }),
        ],
      },
    };
  }
  return { request, result: { data: result } };
}

type Mock = ReturnType<typeof listMock>;

function renderAt(search: string, mocks: Mock[]) {
  searchParams.current = new URLSearchParams(search);
  return render(
    <MockedProvider mocks={mocks}>
      <TransactionsModule periodControl={<p>Period control</p>} />
    </MockedProvider>,
  );
}

const section = () => screen.getByRole("region", { name: "Transactions" });

describe("TransactionsModule", () => {
  it("shows a skeleton while loading", () => {
    renderAt("", [listMock({ first: 25 }, listData(ROWS))]);

    expect(screen.getByRole("heading", { name: "Transactions" })).toBeTruthy();
    expect(screen.getByText("Loading your transactions")).toBeTruthy();
    expect(section().getAttribute("aria-busy")).toBe("true");
  });

  it("shows the count and totals above the grouped rows", async () => {
    renderAt("", [listMock({ first: 25 }, listData(ROWS))]);

    expect(
      await screen.findByRole("heading", { name: "60 transactions" }),
    ).toBeTruthy();
    expect(screen.getByText("Money in").nextSibling?.textContent).toBe(
      "R65\u00A0000",
    );
    expect(screen.getByText("Money out").nextSibling?.textContent).toBe(
      "R12\u00A0345",
    );
    expect(
      screen
        .getAllByRole("heading", { level: 3 })
        .map((heading) => heading.textContent),
    ).toEqual(["December 2026", "November 2026"]);
    expect(section().getAttribute("aria-busy")).toBeNull();
  });

  it("makes each phone row one link to its transaction", async () => {
    renderAt("", [listMock({ first: 25 }, listData(ROWS))]);

    const link = (await screen.findAllByRole("link", { name: /Checkers/ }))[0];
    expect(link.getAttribute("href")).toBe("/transactions/t1");
    expect(link.textContent).toBe(
      "Checkers2 Dec 2026 · GroceriesPendingR450.50",
    );
  });

  it("shows the same rows in a table for desktop", async () => {
    renderAt("", [listMock({ first: 25 }, listData(ROWS))]);

    const table = await screen.findByRole("table", { name: "Transactions" });
    expect(
      within(table)
        .getAllByRole("row")
        .map((row) => row.textContent),
    ).toEqual([
      "MerchantCategoryDateAmountOpen",
      "December 2026",
      "CheckersPendingGroceries2 Dec 2026R450.50",
      "November 2026",
      "Acme PayrollIncome28 Nov 2026+R65\u00A0000.00",
      "WoolworthsDeclinedInsufficient fundsGroceries20 Nov 2026R999.00",
    ]);
    expect(
      within(table)
        .getAllByRole("link")
        .map((link) => link.getAttribute("href")),
    ).toEqual(["/transactions/t1", "/transactions/t2", "/transactions/t3"]);
  });

  it("applies the period and filters from the URL", async () => {
    renderAt("month=2026-11&type=out&category=groceries", [
      listMock(
        {
          period: { month: "2026-11" },
          filter: { direction: "DEBIT", categoryId: "groceries" },
          first: 25,
        },
        listData([ROWS[2]]),
      ),
    ]);

    expect(await screen.findAllByText("Woolworths")).toBeTruthy();
    expect(screen.queryByText("Money in")).toBeNull();
    expect(screen.getByText("Money out")).toBeTruthy();
  });

  it("links to the next page with its cursor in the URL", async () => {
    renderAt("month=2026-11", [
      listMock({ period: { month: "2026-11" }, first: 25 }, listData(ROWS)),
    ]);

    const next = await screen.findByRole("link", { name: "Next" });
    expect(next.getAttribute("href")).toBe(
      "/transactions?month=2026-11&after=c-t3",
    );
    expect(
      screen.getByRole("button", { name: "Previous" }).hasAttribute("disabled"),
    ).toBe(true);
  });

  it("asks for the page before the before cursor", async () => {
    renderAt("before=c-t9", [
      listMock({ last: 25, before: "c-t9" }, listData(ROWS, true, true)),
    ]);

    const previous = await screen.findByRole("link", { name: "Previous" });
    expect(previous.getAttribute("href")).toBe("/transactions?before=c-t1");
  });

  it("says when there are no transactions", async () => {
    renderAt("", [listMock({ first: 25 }, listData([], false))]);

    expect(await screen.findByText("No transactions found")).toBeTruthy();
    expect(screen.queryByRole("table")).toBeNull();
  });

  it("asks for another period when the period is outside the data", async () => {
    renderAt("month=2020-01", [
      listMock(
        { period: { month: "2020-01" }, first: 25 },
        { code: "BAD_USER_INPUT" },
      ),
    ]);

    expect(
      await screen.findByText("No transactions for this period"),
    ).toBeTruthy();
  });

  it("retries after a failure", async () => {
    renderAt("", [
      listMock({ first: 25 }, { code: "INTERNAL_SERVER_ERROR" }),
      listMock({ first: 25 }, listData(ROWS)),
    ]);

    expect(
      await screen.findByText("Couldn't load your transactions"),
    ).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));

    expect(
      await screen.findByRole("heading", { name: "60 transactions" }),
    ).toBeTruthy();
  });
});
