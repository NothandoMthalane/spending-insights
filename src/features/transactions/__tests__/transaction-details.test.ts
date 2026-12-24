import { describe, expect, it, vi } from "vitest";
import type { TransactionDetailsResult } from "../types";
import { buildTransactionDetailsState } from "../utils/transaction-details";

const transaction = {
  id: "t1",
  type: "CARD_PURCHASE" as const,
  accountName: "Everyday Account",
  occurredAt: "2026-12-01T08:15:00Z",
  postedOn: "2026-12-03" as string | null,
  merchant: "Checkers",
  description: "Checkers card purchase",
  longDescription: "Checkers Sandton ZA",
  amount: { amountCents: 45050 },
  direction: "DEBIT" as const,
  status: "COMPLETED" as const,
  category: { id: "groceries", name: "Groceries" },
};

const retry = vi.fn();

function build(
  overrides: Partial<TransactionDetailsResult["transaction"] & object> = {},
) {
  return buildTransactionDetailsState({
    transaction: { ...transaction, ...overrides },
    retry,
  });
}

function ready(overrides = {}) {
  const state = build(overrides);
  if (state.status !== "ready") throw new Error(state.status);
  return state.details;
}

const field = (
  details: ReturnType<typeof ready>,
  label: string,
): string | undefined =>
  details.fields.find((item) => item.label === label)?.value;

describe("buildTransactionDetailsState", () => {
  it("is loading until the transaction arrives", () => {
    expect(buildTransactionDetailsState({ retry })).toEqual({
      status: "loading",
    });
  });

  it("is not found when the transaction is null", () => {
    expect(buildTransactionDetailsState({ transaction: null, retry })).toEqual({
      status: "not-found",
    });
  });

  it("offers a retry on error", () => {
    const state = buildTransactionDetailsState({
      error: new Error("boom"),
      retry,
    });
    expect(state).toEqual({ status: "error", onRetry: retry });
  });

  it("lists every field of a completed payment", () => {
    const details = ready();
    expect(details.fields).toEqual([
      { label: "Type", value: "Card purchase" },
      { label: "Account", value: "Everyday Account" },
      { label: "Date", value: "1 Dec 2026" },
      { label: "Posting date", value: "3 Dec 2026" },
      { label: "Description", value: "Checkers card purchase" },
      { label: "Details", value: "Checkers Sandton ZA" },
      { label: "Category", value: "Groceries" },
    ]);
    expect(details.amount).toBe("R450.50");
    expect(details.kind).toBe("money-out");
    expect(details.postingNote).toBeNull();
  });

  it("shows a pending payment as Pending with a balance note", () => {
    const details = ready({ status: "PENDING", postedOn: null });
    expect(field(details, "Posting date")).toBe("Pending");
    expect(details.pending).toBe(true);
    expect(details.postingNote).toMatch(/available balance/);
  });

  it("shows money in with a plus sign", () => {
    const details = ready({ direction: "CREDIT", type: "SALARY" });
    expect(details.amount).toBe("+R450.50");
    expect(details.kind).toBe("money-in");
  });

  it("does not treat a declined credit or debit as money moving", () => {
    const debit = ready({ status: "DECLINED", postedOn: null });
    expect(debit.kind).toBe("declined");
    expect(debit.amount).toBe("R450.50");
    expect(field(debit, "Posting date")).toBeUndefined();
    const credit = ready({
      status: "DECLINED",
      direction: "CREDIT",
      postedOn: null,
    });
    expect(credit.kind).toBe("declined");
    expect(credit.amount).toBe("R450.50");
  });
});
