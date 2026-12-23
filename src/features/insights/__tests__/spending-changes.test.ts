import { CombinedGraphQLErrors } from "@apollo/client/errors";
import { describe, expect, it, vi } from "vitest";
import type { CategoryChange, SpendingChangesResult } from "../types";
import { buildSpendingChangesState } from "../utils/spending-changes";

const change = (
  id: string,
  name: string,
  previousCents: number,
  spentCents: number,
  changePercent: number | null,
): CategoryChange => ({
  category: { id, name },
  spent: { amountCents: spentCents },
  previousSpent: { amountCents: previousCents },
  change: { amountCents: spentCents - previousCents },
  changePercent,
});

const RISES = [
  change("groceries", "Groceries", 375000, 462000, 23.2),
  change("subscriptions", "Subscriptions", 0, 7199, null),
];

const FALLS = [change("eating-out", "Eating out", 231000, 176150, -23.74)];

const result: SpendingChangesResult = {
  changes: {
    period: {
      comparisonRange: { from: "2026-11-01", to: "2026-11-17" },
    },
    spendingInsights: { biggestRises: RISES, biggestFalls: FALLS },
  },
  period: { month: "2026-12" },
  refreshing: false,
  retry: () => {},
};

describe("buildSpendingChangesState", () => {
  it("is loading before the first answer", () => {
    expect(
      buildSpendingChangesState({ ...result, changes: undefined }),
    ).toEqual({
      status: "loading",
    });
  });

  it("offers a retry when the comparison fails", () => {
    const retry = vi.fn();
    expect(
      buildSpendingChangesState({ ...result, error: new Error("Down"), retry }),
    ).toEqual({ status: "error", onRetry: retry });
  });

  it("asks for another period when the period is outside the data", () => {
    const error = new CombinedGraphQLErrors({
      errors: [{ message: "Bad", extensions: { code: "BAD_USER_INPUT" } }],
    });
    expect(buildSpendingChangesState({ ...result, error })).toEqual({
      status: "bad-period",
    });
  });

  it("says there is nothing to compare with when there is no earlier period", () => {
    const state = buildSpendingChangesState({
      ...result,
      changes: {
        period: { comparisonRange: null },
        spendingInsights: { biggestRises: null, biggestFalls: null },
      },
    });
    expect(state).toEqual({ status: "nothing-to-compare" });
  });

  it("names the period it compares with", () => {
    const state = buildSpendingChangesState(result);
    if (state.status !== "ready") throw new Error(state.status);

    expect(state.comparedWith).toBe("Compared with 1 Nov 2026 to 17 Nov 2026");
  });

  it("describes each rise in words, with a link to its money out", () => {
    const state = buildSpendingChangesState(result);
    if (state.status !== "ready") throw new Error(state.status);

    expect(state.rises).toEqual([
      {
        id: "groceries",
        name: "Groceries",
        href: "/transactions?month=2026-12&type=out&category=groceries",
        amounts: "R3\u00A0750 → R4\u00A0620",
        change: "+R870",
        percent: "up 23%",
      },
      {
        id: "subscriptions",
        name: "Subscriptions",
        href: "/transactions?month=2026-12&type=out&category=subscriptions",
        amounts: "R0 → R72",
        change: "+R72",
        percent: "new this period",
      },
    ]);
  });

  it("describes each fall in words", () => {
    const state = buildSpendingChangesState({ ...result, refreshing: true });
    if (state.status !== "ready") throw new Error(state.status);

    expect(state.falls).toEqual([
      {
        id: "eating-out",
        name: "Eating out",
        href: "/transactions?month=2026-12&type=out&category=eating-out",
        amounts: "R2\u00A0310 → R1\u00A0762",
        change: "-R549",
        percent: "down 24%",
      },
    ]);
    expect(state.refreshing).toBe(true);
  });
});
