import { MockedProvider } from "@apollo/client/testing/react";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { GraphQLError } from "graphql";
import { describe, expect, it, vi } from "vitest";

import {
  CategorySpendingDocument,
  SpendingChangesDocument,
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

type Change = [id: string, name: string, previous: number, spent: number];

const changeData = ([id, name, previous, spent]: Change) => ({
  __typename: "CategoryChange",
  category: { __typename: "Category", id, name },
  spent: { __typename: "Money", amountCents: spent },
  previousSpent: { __typename: "Money", amountCents: previous },
  change: { __typename: "Money", amountCents: spent - previous },
  changePercent: previous === 0 ? null : ((spent - previous) / previous) * 100,
});

function changesMock(
  period: PeriodInput | null,
  result:
    { rises: Change[]; falls: Change[] } | "no-comparison" | { code: string },
) {
  const request = {
    query: SpendingChangesDocument,
    variables: period ? { period } : {},
  };
  if (typeof result === "object" && "code" in result) {
    return {
      request,
      result: {
        errors: [
          new GraphQLError("Failed", { extensions: { code: result.code } }),
        ],
      },
    };
  }
  const compared = result !== "no-comparison";
  return {
    request,
    result: {
      data: {
        period: {
          __typename: "ResolvedPeriod",
          comparisonRange: compared
            ? { __typename: "DateRange", from: "2026-11-01", to: "2026-11-17" }
            : null,
        },
        spendingInsights: {
          __typename: "SpendingInsights",
          biggestRises: compared ? result.rises.map(changeData) : null,
          biggestFalls: compared ? result.falls.map(changeData) : null,
        },
      },
    },
  };
}

const CHANGES: { rises: Change[]; falls: Change[] } = {
  rises: [["groceries", "Groceries", 375000, 462000]],
  falls: [["eating-out", "Eating out", 231000, 176150]],
};

type Mock = ReturnType<typeof categoriesMock> | ReturnType<typeof changesMock>;

function renderAt(search: string, mocks: Mock[]) {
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
    renderAt("", [
      categoriesMock(null, CATEGORIES),
      changesMock(null, "no-comparison"),
    ]);

    expect(screen.getByRole("heading", { name: "Insights" })).toBeTruthy();
    expect(screen.getByText("Loading your spending by category")).toBeTruthy();
    expect(section().getAttribute("aria-busy")).toBe("true");
  });

  it("lists each category with its share, payments and amount", async () => {
    renderAt("", [
      categoriesMock(null, CATEGORIES),
      changesMock(null, "no-comparison"),
    ]);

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
      changesMock({ month: "2026-11" }, "no-comparison"),
    ]);

    const loans = await screen.findByRole("link", { name: /Loans/ });
    expect(loans.getAttribute("href")).toBe(
      "/transactions?month=2026-11&type=out&category=loans",
    );
  });

  it("shows the same categories as a table and back", async () => {
    renderAt("", [
      categoriesMock(null, CATEGORIES),
      changesMock(null, "no-comparison"),
    ]);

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
    renderAt("", [
      categoriesMock(null, []),
      changesMock(null, "no-comparison"),
    ]);

    expect(await screen.findByText("No payments in this period")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "View as table" })).toBeNull();
  });

  it("asks for another period when the period is outside the data", async () => {
    renderAt("month=2020-01", [
      categoriesMock({ month: "2020-01" }, { code: "BAD_USER_INPUT" }),
      changesMock({ month: "2020-01" }, { code: "BAD_USER_INPUT" }),
    ]);

    expect(await screen.findByText("No spending for this period")).toBeTruthy();
    expect(await screen.findByText("No changes for this period")).toBeTruthy();
  });

  it("retries after a failure", async () => {
    renderAt("", [
      categoriesMock(null, { code: "INTERNAL_SERVER_ERROR" }),
      categoriesMock(null, CATEGORIES),
      changesMock(null, "no-comparison"),
    ]);

    fireEvent.click(await screen.findByRole("button", { name: "Try again" }));
    expect(await screen.findByRole("link", { name: /Loans/ })).toBeTruthy();
  });

  it("shows the biggest rises and falls with words and icons", async () => {
    renderAt("", [
      categoriesMock(null, CATEGORIES),
      changesMock(null, CHANGES),
    ]);

    await screen.findByText("+R870");
    const rises = screen.getByRole("region", { name: "Biggest rises" });
    expect(rises.textContent).toContain(
      "Compared with 1 Nov 2026 to 17 Nov 2026",
    );
    const groceries = within(rises).getByRole("link", { name: /Groceries/ });
    expect(groceries.textContent).toBe(
      "GroceriesR3\u00A0750 → R4\u00A0620+R870up 23%",
    );
    expect(groceries.getAttribute("href")).toBe(
      "/transactions?type=out&category=groceries",
    );

    const falls = screen.getByRole("region", { name: "Biggest falls" });
    expect(
      within(falls).getByRole("link", { name: /Eating out/ }).textContent,
    ).toBe("Eating outR2\u00A0310 → R1\u00A0762-R549down 24%");
  });

  it("says when a direction has no categories", async () => {
    renderAt("", [
      categoriesMock(null, CATEGORIES),
      changesMock(null, { rises: CHANGES.rises, falls: [] }),
    ]);

    expect(await screen.findByText("No category went down.")).toBeTruthy();
  });

  it("says when there is nothing to compare with", async () => {
    renderAt("", [
      categoriesMock(null, CATEGORIES),
      changesMock(null, "no-comparison"),
    ]);

    expect(await screen.findByText("Nothing to compare with")).toBeTruthy();
  });

  it("keeps the categories when the comparison fails, and retries it", async () => {
    renderAt("", [
      categoriesMock(null, CATEGORIES),
      changesMock(null, { code: "INTERNAL_SERVER_ERROR" }),
      changesMock(null, CHANGES),
    ]);

    expect(
      await screen.findByText("We couldn't compare with the last period"),
    ).toBeTruthy();
    expect(await screen.findByRole("link", { name: /Loans/ })).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(
      await screen.findByRole("region", { name: "Biggest rises" }),
    ).toBeTruthy();
  });
});
