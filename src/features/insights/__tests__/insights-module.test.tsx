import { MockedProvider } from "@apollo/client/testing/react";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { GraphQLError } from "graphql";
import { describe, expect, it, vi } from "vitest";

import {
  CategorySpendingDocument,
  type PeriodInput,
} from "@/__generated__/graphql";
import { InsightsModule } from "../insights-module";

const { searchParams } = vi.hoisted(() => ({
  searchParams: { current: new URLSearchParams() },
}));
vi.mock("next/navigation", () => ({
  useSearchParams: () => searchParams.current,
}));

type Category = [
  id: string,
  name: string,
  cents: number,
  share: number,
  payments: number,
];

function categoriesMock(
  period: PeriodInput | null,
  result: Category[] | { code: string },
) {
  const request = {
    query: CategorySpendingDocument,
    variables: period ? { period } : {},
  };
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
  return {
    request,
    result: {
      data: {
        spendingInsights: {
          __typename: "SpendingInsights",
          categories: result.map(([id, name, cents, share, payments]) => ({
            __typename: "CategorySpending",
            category: { __typename: "Category", id, name },
            spent: { __typename: "Money", amountCents: cents },
            sharePercent: share,
            paymentCount: payments,
          })),
        },
      },
    },
  };
}

const CATEGORIES: Category[] = [
  ["loans", "Loans", 2177000, 52.9, 2],
  ["groceries", "Groceries", 1890000, 45.93, 71],
  ["subscriptions", "Subscriptions", 7199, 0.17, 1],
];

function renderAt(search: string, mocks: ReturnType<typeof categoriesMock>[]) {
  searchParams.current = new URLSearchParams(search);
  return render(
    <MockedProvider mocks={mocks}>
      <InsightsModule periodControl={<p>Period control</p>} />
    </MockedProvider>,
  );
}

const section = () =>
  screen.getByRole("region", { name: "Spending by category" });

describe("InsightsModule", () => {
  it("shows a skeleton while loading", () => {
    renderAt("", [categoriesMock(null, CATEGORIES)]);

    expect(screen.getByRole("heading", { name: "Insights" })).toBeTruthy();
    expect(screen.getByText("Loading your spending by category")).toBeTruthy();
    expect(section().getAttribute("aria-busy")).toBe("true");
  });

  it("lists each category with its share, payments and amount", async () => {
    renderAt("", [categoriesMock(null, CATEGORIES)]);

    const groceries = await screen.findByRole("link", { name: /Groceries/ });
    expect(groceries.textContent).toBe(
      "Groceries46% · 71 paymentsR18\u00A0900",
    );
    expect(section().textContent).toContain("R40\u00A0742 across 74 payments");
    expect(screen.getByText("Under 1% · 1 payment")).toBeTruthy();
    expect(section().getAttribute("aria-busy")).toBeNull();
  });

  it("opens each category's money out for the same period", async () => {
    renderAt("month=2026-11", [
      categoriesMock({ month: "2026-11" }, CATEGORIES),
    ]);

    const loans = await screen.findByRole("link", { name: /Loans/ });
    expect(loans.getAttribute("href")).toBe(
      "/transactions?month=2026-11&type=out&category=loans",
    );
  });

  it("shows the same categories as a table and back", async () => {
    renderAt("", [categoriesMock(null, CATEGORIES)]);

    fireEvent.click(
      await screen.findByRole("button", { name: "View as table" }),
    );
    const table = screen.getByRole("table", { name: "Spending by category" });
    const rows = within(table)
      .getAllByRole("row")
      .map((row) => row.textContent);
    expect(rows).toEqual([
      "CategorySharePaymentsSpent",
      "Loans53%2R21\u00A0770",
      "Groceries46%71R18\u00A0900",
      "SubscriptionsUnder 1%1R72",
    ]);
    expect(screen.queryByRole("link", { name: /Loans/ })).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "View as chart" }));
    expect(screen.getByRole("link", { name: /Loans/ })).toBeTruthy();
    expect(screen.queryByRole("table")).toBeNull();
  });

  it("says when nothing was spent in the period", async () => {
    renderAt("", [categoriesMock(null, [])]);

    expect(await screen.findByText("No payments in this period")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "View as table" })).toBeNull();
  });

  it("asks for another period when the period is outside the data", async () => {
    renderAt("month=2020-01", [
      categoriesMock({ month: "2020-01" }, { code: "BAD_USER_INPUT" }),
    ]);

    expect(await screen.findByText("No spending for this period")).toBeTruthy();
  });

  it("retries after a failure", async () => {
    renderAt("", [
      categoriesMock(null, { code: "INTERNAL_SERVER_ERROR" }),
      categoriesMock(null, CATEGORIES),
    ]);

    fireEvent.click(await screen.findByRole("button", { name: "Try again" }));
    expect(await screen.findByRole("link", { name: /Loans/ })).toBeTruthy();
  });
});
