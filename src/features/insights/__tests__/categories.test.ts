import { CombinedGraphQLErrors } from "@apollo/client/errors";
import { describe, expect, it, vi } from "vitest";
import type { CategorySpending } from "../types";
import {
  buildCategoryHref,
  buildCategoryState,
  formatCategoryShare,
} from "../utils/categories";

const category = (
  id: string,
  name: string,
  amountCents: number,
  sharePercent: number,
  paymentCount: number,
): CategorySpending => ({
  category: { id, name },
  spent: { amountCents },
  sharePercent,
  paymentCount,
});

const CATEGORIES = [
  category("loans", "Loans", 2177000, 52.9, 2),
  category("groceries", "Groceries", 1890000, 45.92, 71),
  category("fees", "Fees", 48000, 1.17, 1),
  category("subscriptions", "Subscriptions", 7199, 0.01, 1),
];

const result = {
  categories: CATEGORIES,
  period: null,
  refreshing: false,
  retry: () => {},
};

describe("formatCategoryShare", () => {
  it("rounds the share to a whole percent", () => {
    expect(formatCategoryShare(52.9)).toBe("53%");
    expect(formatCategoryShare(1.17)).toBe("1%");
    expect(formatCategoryShare(100)).toBe("100%");
  });

  it("reads Under 1% when a share would round to nothing", () => {
    expect(formatCategoryShare(0.49)).toBe("Under 1%");
    expect(formatCategoryShare(0.01)).toBe("Under 1%");
  });
});

describe("buildCategoryHref", () => {
  it("opens money out in that category for the default period", () => {
    expect(buildCategoryHref(null, "groceries")).toBe(
      "/transactions?type=out&category=groceries",
    );
  });

  it("keeps the chosen month or range", () => {
    expect(buildCategoryHref({ month: "2026-11" }, "eating-out")).toBe(
      "/transactions?month=2026-11&type=out&category=eating-out",
    );
    expect(buildCategoryHref({ range: "LAST_3_MONTHS" }, "fees")).toBe(
      "/transactions?range=last-3-months&type=out&category=fees",
    );
  });
});

describe("buildCategoryState", () => {
  it("is loading before the first answer", () => {
    expect(buildCategoryState({ ...result, categories: undefined })).toEqual({
      status: "loading",
    });
  });

  it("offers a retry when the request fails", () => {
    const retry = vi.fn();
    const state = buildCategoryState({
      ...result,
      error: new Error("Network down"),
      retry,
    });
    expect(state).toEqual({ status: "error", onRetry: retry });
  });

  it("asks for another period when the period is outside the data", () => {
    const error = new CombinedGraphQLErrors({
      errors: [{ message: "Bad", extensions: { code: "BAD_USER_INPUT" } }],
    });
    expect(buildCategoryState({ ...result, error })).toEqual({
      status: "bad-period",
    });
  });

  it("is empty when nothing was spent", () => {
    expect(buildCategoryState({ ...result, categories: [] })).toEqual({
      status: "empty",
    });
  });

  it("builds a row per category with its share, payments and link", () => {
    const state = buildCategoryState({
      ...result,
      period: { month: "2026-11" },
    });
    if (state.status !== "ready") throw new Error(state.status);

    expect(state.rows[0]).toEqual({
      id: "loans",
      name: "Loans",
      href: "/transactions?month=2026-11&type=out&category=loans",
      share: "53%",
      payments: "2 payments",
      paymentCount: 2,
      spent: "R21\u00A0770",
      barPercent: 100,
    });
    expect(state.rows.map((row) => row.payments)).toEqual([
      "2 payments",
      "71 payments",
      "1 payment",
      "1 payment",
    ]);
    expect(state.rows[3].share).toBe("Under 1%");
  });

  it("sizes each bar against the largest category", () => {
    const state = buildCategoryState(result);
    if (state.status !== "ready") throw new Error(state.status);

    expect(state.rows[1].barPercent).toBeCloseTo((1890000 / 2177000) * 100);
  });

  it("sums the categories into the money out line", () => {
    const state = buildCategoryState({ ...result, refreshing: true });
    if (state.status !== "ready") throw new Error(state.status);

    expect(state.summary).toBe("R41\u00A0222 across 75 payments");
    expect(state.refreshing).toBe(true);
  });
});
