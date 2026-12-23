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
  type PeriodInput,
  SpendingSummaryDocument,
} from "@/__generated__/graphql";
import { OverviewModule } from "../overview-module";

const { searchParams } = vi.hoisted(() => ({
  searchParams: { current: new URLSearchParams() },
}));
vi.mock("next/navigation", () => ({
  useSearchParams: () => searchParams.current,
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

const BALANCE = balanceMock({ available: 4244083, current: 4363968 });
const SUMMARY = summaryMock(null, {
  income: 6500000,
  spent: 3815987,
  average: 224470,
  payments: 74,
});
type Mock = ReturnType<typeof balanceMock> | ReturnType<typeof summaryMock>;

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

const figuresSection = () =>
  screen.getByRole("region", { name: "Money in and out for this period" });

describe("OverviewModule", () => {
  it("shows skeletons for each section while loading", () => {
    renderAt("", [BALANCE, SUMMARY]);

    expect(screen.getByRole("heading", { name: "Overview" })).toBeTruthy();
    expect(screen.getByText("Loading your balance")).toBeTruthy();
    expect(screen.getByText("Loading your figures")).toBeTruthy();
    expect(figuresSection().getAttribute("aria-busy")).toBe("true");
  });

  it("shows the balance as of now, with cents", async () => {
    renderAt("", [BALANCE, SUMMARY]);

    expect(await screen.findByText("Main Account")).toBeTruthy();
    await waitFor(() =>
      expect(figure("Available balance now")).toBe("R42\u00A0440.83"),
    );
    expect(figure("Current balance now")).toBe("R43\u00A0639.68");
  });

  it("shows the period's figures in whole rand", async () => {
    renderAt("", [BALANCE, SUMMARY]);

    await waitFor(() => expect(figure("Payments")).toBe("74"));
    expect(figure("Money in")).toBe("R65\u00A0000");
    expect(figure("Money out")).toBe("R38\u00A0160");
    expect(figure("Average per day")).toBe("R2\u00A0245");
    expect(figuresSection().getAttribute("aria-busy")).toBeNull();
  });

  it("puts the period control between the balance and the figures", async () => {
    renderAt("", [BALANCE, SUMMARY]);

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

  it("asks for the period in the URL", async () => {
    renderAt("?range=last-3-months", [
      BALANCE,
      summaryMock(
        { range: "LAST_3_MONTHS" },
        { income: 100, spent: 100, average: 100, payments: 1 },
      ),
    ]);

    await waitFor(() => expect(figure("Payments")).toBe("1"));
  });

  it("shows empty states for a customer with no transactions", async () => {
    renderAt("", [
      balanceMock({ available: 0, current: 0 }),
      summaryMock(null, { income: 0, spent: 0, average: 0, payments: 0 }),
    ]);

    expect(
      await screen.findByText("No money in or out in this period"),
    ).toBeTruthy();
    await waitFor(() => expect(figure("Available balance now")).toBe("R0.00"));
  });

  it("recovers when a retry succeeds", async () => {
    renderAt("", [
      BALANCE,
      summaryMock(null, { error: new Error("Network down") }),
      SUMMARY,
    ]);

    const alert = await screen.findByRole("alert");
    expect(within(alert).getByText("Couldn't load your figures")).toBeTruthy();
    fireEvent.click(within(alert).getByRole("button", { name: "Try again" }));

    await waitFor(() => expect(figure("Payments")).toBe("74"));
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("keeps the balance when the figures fail", async () => {
    renderAt("", [BALANCE, summaryMock(null, { code: "INTERNAL" })]);

    expect(await screen.findByText("Couldn't load your figures")).toBeTruthy();
    await waitFor(() =>
      expect(figure("Available balance now")).toBe("R42\u00A0440.83"),
    );
  });

  it("keeps the figures when the balance fails", async () => {
    renderAt("", [balanceMock({ error: new Error("Network down") }), SUMMARY]);

    expect(await screen.findByText("Couldn't load your balance")).toBeTruthy();
    expect(screen.getByRole("heading", { name: "Overview" })).toBeTruthy();
    await waitFor(() => expect(figure("Payments")).toBe("74"));
  });

  it("leaves the reset to the period control when the period is outside the data", async () => {
    renderAt("?month=2000-01", [
      BALANCE,
      summaryMock({ month: "2000-01" }, { code: "BAD_USER_INPUT" }),
    ]);

    expect(await screen.findByText("No figures for this period")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Try again" })).toBeNull();
    expect(await screen.findByText("Main Account")).toBeTruthy();
  });
});
