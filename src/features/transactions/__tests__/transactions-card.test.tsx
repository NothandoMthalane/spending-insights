import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { TransactionsCard } from "../components/transactions-card";
import type { TransactionRow, TransactionsState } from "../types";

const row = (overrides: Partial<TransactionRow>): TransactionRow => ({
  id: "t1",
  href: "/transactions/t1",
  merchant: "Checkers",
  categoryId: "groceries",
  categoryName: "Groceries",
  date: "2 Dec 2026",
  amount: "R450.50",
  kind: "money-out",
  pending: false,
  ...overrides,
});

const ready = (rows: TransactionRow[]): TransactionsState => ({
  status: "ready",
  count: "3 transactions",
  totals: [{ label: "Money out", value: "R451", moneyIn: false }],
  groups: [{ id: "2026-12", heading: "December 2026", rows }],
  paging: { previousHref: null, nextHref: null },
  refreshing: false,
});

describe("TransactionsCard", () => {
  it("marks a declined payment in words with its reason", () => {
    render(
      <TransactionsCard
        state={ready([
          row({ kind: "declined", amount: "R999.00", merchant: "Woolworths" }),
        ])}
      />,
    );

    expect(screen.getAllByText("Declined")).toHaveLength(2);
    expect(screen.getAllByText("Insufficient funds")).toHaveLength(2);
    expect(screen.queryByText("Pending")).toBeNull();
  });

  it("marks a pending payment", () => {
    render(<TransactionsCard state={ready([row({ pending: true })])} />);

    expect(screen.getAllByText("Pending")).toHaveLength(2);
  });

  it("shows money in with a plus sign", () => {
    render(
      <TransactionsCard
        state={ready([row({ kind: "money-in", amount: "+R65.00" })])}
      />,
    );

    expect(screen.getAllByText("+R65.00")).toHaveLength(2);
  });

  it("hides the pager when there is only one page", () => {
    render(<TransactionsCard state={ready([row({})])} />);

    expect(screen.queryByRole("navigation")).toBeNull();
  });

  it("has a retry button when loading fails", () => {
    let retried = false;
    render(
      <TransactionsCard
        state={{
          status: "error",
          onRetry: () => {
            retried = true;
          },
        }}
      />,
    );

    screen.getByRole("button", { name: "Try again" }).click();
    expect(retried).toBe(true);
  });
});
