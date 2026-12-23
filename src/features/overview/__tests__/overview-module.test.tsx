import { MockedProvider } from "@apollo/client/testing/react";
import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { GraphQLError } from "graphql";
import { describe, expect, it, vi } from "vitest";

import {
  AccountBalanceDocument,
  type Granularity,
  MainInsightDocument,
  type PeriodInput,
  SpendingSummaryDocument,
  SpendingTrendDocument,
} from "@/__generated__/graphql";
import { OverviewModule } from "../overview-module";

const { searchParams } = vi.hoisted(() => ({
  searchParams: { current: new URLSearchParams() },
}));
vi.mock("next/navigation", () => ({
  useSearchParams: () => searchParams.current,
}));

vi.mock("../components/trend-chart", () => ({
  default: ({ rows }: { rows: unknown[] }) => (
    <div data-testid="trend-chart" data-points={rows.length} />
  ),
}));

const money = (amountCents: number) => ({ __typename: "Money", amountCents });

type Failure = { error: Error } | { code: string };

const failWith = (failure: Failure) =>
  "error" in failure
    ? { error: failure.error }
    : {
        result: {
          errors: [
            new GraphQLError("Failed", {
              extensions: { code: failure.code },
            }),
          ],
        },
      };

function balanceMock(
  result: { available: number; current: number; name?: string } | Failure,
) {
  const request = { query: AccountBalanceDocument, variables: {} };
  if ("error" in result || "code" in result) {
    return { request, ...failWith(result) };
  }
  return {
    request,
    result: {
      data: {
        me: {
          __typename: "Customer",
          id: "customer-1",
          account: {
            __typename: "Account",
            id: "account-1",
            name: result.name ?? "Main Account",
            availableBalance: money(result.available),
            currentBalance: money(result.current),
          },
        },
      },
    },
  };
}

type SummaryResult = {
  income: number;
  spent: number;
  average: number;
  payments: number;
};

function summaryMock(
  period: PeriodInput | null,
  result: SummaryResult | Failure,
) {
  const request = {
    query: SpendingSummaryDocument,
    variables: period ? { period } : {},
  };
  if ("error" in result || "code" in result) {
    return { request, ...failWith(result) };
  }
  return {
    request,
    result: {
      data: {
        spendingSummary: {
          __typename: "SpendingSummary",
          totalIncome: money(result.income),
          totalSpent: money(result.spent),
          averageDailySpend: money(result.average),
          paymentCount: result.payments,
        },
      },
    },
  };
}

type Point = [from: string, to: string, cents: number];

function trendMock(
  period: PeriodInput | null,
  result: { granularity: Granularity; points: Point[] } | Failure,
) {
  const request = {
    query: SpendingTrendDocument,
    variables: period ? { period } : {},
  };
  if ("error" in result || "code" in result) {
    return { request, ...failWith(result) };
  }
  return {
    request,
    result: {
      data: {
        spendingTrend: {
          __typename: "SpendingTrend",
          granularity: result.granularity,
          points: result.points.map(([from, to, cents]) => ({
            __typename: "SpendingPoint",
            from,
            to,
            spent: money(cents),
          })),
        },
      },
    },
  };
}

function insightMock(
  period: PeriodInput | null,
  result: "spent-more" | "nothing-spent" | Failure,
) {
  const request = {
    query: MainInsightDocument,
    variables: period ? { period } : {},
  };
  if (typeof result !== "string") {
    return { request, ...failWith(result) };
  }
  return {
    request,
    result: {
      data: {
        period: {
          __typename: "ResolvedPeriod",
          month: "2026-12",
          range: {
            __typename: "DateRange",
            from: "2026-12-01",
            to: "2026-12-17",
          },
          comparisonRange: {
            __typename: "DateRange",
            from: "2026-11-01",
            to: "2026-11-17",
          },
        },
        spendingInsights: {
          __typename: "SpendingInsights",
          main:
            result === "nothing-spent"
              ? null
              : {
                  __typename: "MainInsight",
                  direction: "UP",
                  change: money(151978),
                  category: {
                    __typename: "Category",
                    id: "groceries",
                    name: "Groceries",
                  },
                  categoryChange: money(87000),
                  isMainCause: true,
                },
        },
      },
    },
  };
}

const BALANCE = balanceMock({ available: 4244083, current: 4363968 });
const SUMMARY = summaryMock(null, {
  income: 6500000,
  spent: 3815987,
  average: 224470,
  payments: 74,
});
const DAYS: Point[] = [
  ["2026-12-01", "2026-12-01", 2668745],
  ["2026-12-02", "2026-12-02", 90995],
  ["2026-12-03", "2026-12-03", 0],
];
const TREND = trendMock(null, { granularity: "DAY", points: DAYS });
const INSIGHT = insightMock(null, "spent-more");

type Mock =
  | ReturnType<typeof balanceMock>
  | ReturnType<typeof summaryMock>
  | ReturnType<typeof trendMock>
  | ReturnType<typeof insightMock>;

function renderAt(search: string, mocks: Mock[]) {
  searchParams.current = new URLSearchParams(search);
  return render(
    <MockedProvider mocks={mocks}>
      <OverviewModule periodControl={<p>Period control</p>} />
    </MockedProvider>,
  );
}

const figure = (label: string) =>
  screen.getByText(label, { selector: "dt" }).nextElementSibling?.textContent;

const insightSection = () =>
  screen.getByRole("region", { name: "Main insight" });

const figuresSection = () =>
  screen.getByRole("region", { name: "Money in and out for this period" });

describe("OverviewModule", () => {
  it("shows skeletons for each section while loading", () => {
    renderAt("", [BALANCE, SUMMARY, TREND, INSIGHT]);

    expect(screen.getByRole("heading", { name: "Overview" })).toBeTruthy();
    expect(screen.getByText("Loading your balance")).toBeTruthy();
    expect(screen.getByText("Loading your figures")).toBeTruthy();
    expect(screen.getByText("Loading your spending trend")).toBeTruthy();
    expect(screen.getByText("Loading your main insight")).toBeTruthy();
    expect(figuresSection().getAttribute("aria-busy")).toBe("true");
  });

  it("shows the balance as of now, with cents", async () => {
    renderAt("", [BALANCE, SUMMARY, TREND, INSIGHT]);

    expect(await screen.findByText("Main Account")).toBeTruthy();
    await waitFor(() =>
      expect(figure("Available balance now")).toBe("R42\u00A0440.83"),
    );
    expect(figure("Current balance now")).toBe("R43\u00A0639.68");
  });

  it("shows the period's figures in whole rand", async () => {
    renderAt("", [BALANCE, SUMMARY, TREND, INSIGHT]);

    await waitFor(() => expect(figure("Payments")).toBe("74"));
    expect(figure("Money in")).toBe("R65\u00A0000");
    expect(figure("Money out")).toBe("R38\u00A0160");
    expect(figure("Average per day")).toBe("R2\u00A0245");
    expect(figuresSection().getAttribute("aria-busy")).toBeNull();
  });

  it("puts the period control between the balance and the figures", async () => {
    renderAt("", [BALANCE, SUMMARY, TREND, INSIGHT]);

    const control = screen.getByText("Period control");
    const heading = screen.getByRole("heading", { name: "Overview" });
    expect(
      heading.compareDocumentPosition(control) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(
      control.compareDocumentPosition(figuresSection()) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  it("draws the trend with a summary a screen reader can read", async () => {
    renderAt("", [BALANCE, SUMMARY, TREND, INSIGHT]);

    expect(
      await screen.findByRole("heading", { name: "Spending by day" }),
    ).toBeTruthy();
    const chart = screen.getByRole("img", { name: /^Spending by day, / });
    expect(chart.getAttribute("aria-label")).toBe(
      "Spending by day, 1 Dec 2026 to 3 Dec 2026. Highest: 1 Dec 2026, R26\u00A0687.",
    );
    expect(
      (await within(chart).findByTestId("trend-chart")).dataset.points,
    ).toBe("3");
  });

  it("shows the same points as a table and back", async () => {
    renderAt("", [BALANCE, SUMMARY, TREND, INSIGHT]);

    fireEvent.click(
      await screen.findByRole("button", { name: "View as table" }),
    );
    const table = screen.getByRole("table", { name: "Spending by day" });
    const rows = within(table)
      .getAllByRole("row")
      .slice(1)
      .map((row) => row.textContent);
    expect(rows).toEqual([
      "1 Dec 2026R26\u00A0687",
      "2 Dec 2026R910",
      "3 Dec 2026R0",
    ]);
    expect(screen.queryByRole("img", { name: /Spending by day/ })).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "View as chart" }));
    expect(screen.getByRole("img", { name: /Spending by day/ })).toBeTruthy();
    expect(screen.queryByRole("table")).toBeNull();
  });

  it("asks for the period in the URL", async () => {
    renderAt("?range=last-3-months", [
      BALANCE,
      summaryMock(
        { range: "LAST_3_MONTHS" },
        { income: 100, spent: 100, average: 100, payments: 1 },
      ),
      trendMock(
        { range: "LAST_3_MONTHS" },
        {
          granularity: "WEEK",
          points: [["2026-09-01", "2026-09-06", 100]],
        },
      ),
      insightMock({ range: "LAST_3_MONTHS" }, "spent-more"),
    ]);

    expect(
      await screen.findByRole("heading", { name: "Spending by week" }),
    ).toBeTruthy();
    await waitFor(() => expect(figure("Payments")).toBe("1"));
  });

  it("shows empty states for a customer with no transactions", async () => {
    renderAt("", [
      balanceMock({ available: 0, current: 0 }),
      summaryMock(null, { income: 0, spent: 0, average: 0, payments: 0 }),
      trendMock(null, {
        granularity: "DAY",
        points: [
          ["2026-12-01", "2026-12-01", 0],
          ["2026-12-02", "2026-12-02", 0],
        ],
      }),
      insightMock(null, "nothing-spent"),
    ]);

    expect(
      await screen.findByText("No money in or out in this period"),
    ).toBeTruthy();
    expect(await screen.findByText("No payments in this period")).toBeTruthy();
    expect(await screen.findByText("No spending in this period")).toBeTruthy();
    expect(
      screen.getByRole("heading", { name: "Spending by day" }),
    ).toBeTruthy();
    expect(screen.queryByRole("button", { name: "View as table" })).toBeNull();
    await waitFor(() => expect(figure("Available balance now")).toBe("R0.00"));
  });

  it("recovers when a retry succeeds", async () => {
    renderAt("", [
      BALANCE,
      summaryMock(null, { error: new Error("Network down") }),
      SUMMARY,
      TREND,
      INSIGHT,
    ]);

    const alert = await screen.findByRole("alert");
    expect(within(alert).getByText("Couldn't load your figures")).toBeTruthy();
    fireEvent.click(within(alert).getByRole("button", { name: "Try again" }));

    await waitFor(() => expect(figure("Payments")).toBe("74"));
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("keeps the balance and trend when the figures fail", async () => {
    renderAt("", [
      BALANCE,
      summaryMock(null, { code: "INTERNAL" }),
      TREND,
      INSIGHT,
    ]);

    expect(await screen.findByText("Couldn't load your figures")).toBeTruthy();
    expect(
      await screen.findByRole("img", { name: /Spending by day/ }),
    ).toBeTruthy();
    await waitFor(() =>
      expect(figure("Available balance now")).toBe("R42\u00A0440.83"),
    );
  });

  it("keeps the figures and trend when the balance fails", async () => {
    renderAt("", [
      balanceMock({ error: new Error("Network down") }),
      SUMMARY,
      TREND,
      INSIGHT,
    ]);

    expect(await screen.findByText("Couldn't load your balance")).toBeTruthy();
    expect(screen.getByRole("heading", { name: "Overview" })).toBeTruthy();
    await waitFor(() => expect(figure("Payments")).toBe("74"));
    expect(
      await screen.findByRole("img", { name: /Spending by day/ }),
    ).toBeTruthy();
  });

  it("keeps the balance and figures when the trend fails", async () => {
    renderAt("", [
      BALANCE,
      SUMMARY,
      trendMock(null, { error: new Error("Network down") }),
      INSIGHT,
    ]);

    expect(
      await screen.findByText("Couldn't load your spending trend"),
    ).toBeTruthy();
    await waitFor(() => expect(figure("Payments")).toBe("74"));
  });

  it("leaves the reset to the period control when the period is outside the data", async () => {
    renderAt("?month=2000-01", [
      BALANCE,
      summaryMock({ month: "2000-01" }, { code: "BAD_USER_INPUT" }),
      trendMock({ month: "2000-01" }, { code: "BAD_USER_INPUT" }),
      insightMock({ month: "2000-01" }, { code: "BAD_USER_INPUT" }),
    ]);

    expect(await screen.findByText("No figures for this period")).toBeTruthy();
    expect(
      await screen.findByText("No spending trend for this period"),
    ).toBeTruthy();
    expect(await screen.findByText("No insight for this period")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Try again" })).toBeNull();
    expect(await screen.findByText("Main Account")).toBeTruthy();
  });

  it("shows the main insight with a link to see why", async () => {
    renderAt("?month=2026-12", [
      BALANCE,
      summaryMock(
        { month: "2026-12" },
        { income: 100, spent: 100, average: 100, payments: 1 },
      ),
      trendMock({ month: "2026-12" }, { granularity: "DAY", points: DAYS }),
      insightMock({ month: "2026-12" }, "spent-more"),
    ]);

    const heading = await screen.findByRole("heading", {
      level: 2,
      name: /^You spent/,
    });
    expect(heading.textContent).toBe(
      "You spent R1\u00A0520 more than by this point last month, mostly on groceries",
    );
    expect(
      within(insightSection()).getByText(/^Groceries went up by/).textContent,
    ).toBe("Groceries went up by R870.");
    expect(
      within(insightSection())
        .getByRole("link", { name: "See why" })
        .getAttribute("href"),
    ).toBe("/insights?month=2026-12");
  });

  it("puts the main insight between the period control and the figures", async () => {
    renderAt("", [BALANCE, SUMMARY, TREND, INSIGHT]);

    await screen.findByRole("link", { name: "See why" });
    const control = screen.getByText("Period control");
    expect(
      control.compareDocumentPosition(insightSection()) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(
      insightSection().compareDocumentPosition(figuresSection()) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  it("keeps the figures when the comparison fails, and retries it", async () => {
    renderAt("", [
      BALANCE,
      SUMMARY,
      TREND,
      insightMock(null, { code: "INTERNAL" }),
      INSIGHT,
    ]);

    const alert = await within(insightSection()).findByRole("alert");
    expect(
      within(alert).getByText("We couldn't compare with the last period"),
    ).toBeTruthy();
    await waitFor(() => expect(figure("Payments")).toBe("74"));

    fireEvent.click(within(alert).getByRole("button", { name: "Try again" }));
    expect(await screen.findByRole("link", { name: "See why" })).toBeTruthy();
  });
});
