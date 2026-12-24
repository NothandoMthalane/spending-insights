import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import type { TransactionDetails } from "../types";
import { TransactionDetailsCard } from "../components/transaction-details-card";

const details: TransactionDetails = {
  merchant: "Checkers",
  categoryId: "groceries",
  categoryName: "Groceries",
  amount: "R450.50",
  kind: "money-out",
  pending: false,
  fields: [
    { label: "Type", value: "Card purchase" },
    { label: "Account", value: "Everyday Account" },
  ],
  postingNote: null,
};

describe("TransactionDetailsCard", () => {
  it("shows the heading, amount and fields", () => {
    render(<TransactionDetailsCard state={{ status: "ready", details }} />);
    expect(
      screen.getByRole("heading", { level: 1, name: "Checkers" }),
    ).toBeTruthy();
    expect(screen.getByText("R450.50")).toBeTruthy();
    expect(screen.getByText("Type").nextElementSibling?.textContent).toBe(
      "Card purchase",
    );
  });

  it("shows money in in green", () => {
    render(
      <TransactionDetailsCard
        state={{
          status: "ready",
          details: { ...details, amount: "+R450.50", kind: "money-in" },
        }}
      />,
    );
    expect(screen.getByText("+R450.50").className).toContain("text-down");
  });

  it("shows Pending and its note", () => {
    render(
      <TransactionDetailsCard
        state={{
          status: "ready",
          details: {
            ...details,
            pending: true,
            postingNote: "It already counts against your available balance.",
          },
        }}
      />,
    );
    expect(screen.getByText("Pending")).toBeTruthy();
    expect(screen.getByText(/already counts/)).toBeTruthy();
  });

  it("shows the Declined badge and reason, with the amount struck out", () => {
    render(
      <TransactionDetailsCard
        state={{
          status: "ready",
          details: { ...details, kind: "declined" },
        }}
      />,
    );
    expect(screen.getByText("Declined")).toBeTruthy();
    expect(screen.getByText("Insufficient funds")).toBeTruthy();
    expect(screen.getByText("R450.50").className).not.toContain("text-down");
    expect(screen.getByText("R450.50").className).toContain("line-through");
  });

  it("shows a loading state", () => {
    render(<TransactionDetailsCard state={{ status: "loading" }} />);
    expect(screen.getByText("Loading the transaction")).toBeTruthy();
  });

  it("offers a retry on error", () => {
    const onRetry = vi.fn();
    render(<TransactionDetailsCard state={{ status: "error", onRetry }} />);
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(onRetry).toHaveBeenCalledOnce();
  });
});
