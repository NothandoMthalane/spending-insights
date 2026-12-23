import { CombinedGraphQLErrors } from "@apollo/client/errors";
import { describe, expect, it, vi } from "vitest";
import type {
  ChangeDirection,
  MainInsightQuery,
} from "@/__generated__/graphql";
import type { MainInsightResult } from "../types";
import { buildMainInsightState } from "../utils/main-insight";

const DECEMBER_SO_FAR = {
  month: "2026-12",
  range: { from: "2026-12-01", to: "2026-12-17" },
  comparisonRange: { from: "2026-11-01", to: "2026-11-17" },
};

type Main = {
  direction: ChangeDirection | null;
  change: number | null;
  category: { id: string; name: string } | null;
  categoryChange: number | null;
  isMainCause: boolean;
};

const GROCERIES = { id: "groceries", name: "Groceries" };

const GROCERIES_UP: Main = {
  direction: "UP",
  change: 151978,
  category: GROCERIES,
  categoryChange: 87000,
  isMainCause: true,
};

function insight(
  main: Main | null,
  period: MainInsightQuery["period"] = DECEMBER_SO_FAR,
): MainInsightQuery {
  return {
    period,
    spendingInsights: {
      main: main && {
        direction: main.direction,
        change: main.change === null ? null : { amountCents: main.change },
        category: main.category,
        categoryChange:
          main.categoryChange === null
            ? null
            : { amountCents: main.categoryChange },
        isMainCause: main.isMainCause,
      },
    },
  };
}

function result(overrides: Partial<MainInsightResult>): MainInsightResult {
  return {
    period: null,
    refreshing: false,
    retry: () => {},
    ...overrides,
  };
}

const ready = (main: Main | null, period?: MainInsightQuery["period"]) => {
  const state = buildMainInsightState(
    result({ insight: insight(main, period) }),
  );
  if (state.status !== "ready") throw new Error(`Got ${state.status}`);
  return state;
};

describe("buildMainInsightState", () => {
  it("says how much more was spent and the category mostly behind it", () => {
    const state = ready(GROCERIES_UP);

    expect(state.direction).toBe("UP");
    expect(state.headline).toBe(
      "You spent R1\u00A0520 more than by this point last month, mostly on groceries",
    );
    expect(state.detail).toBe("Groceries went up by R870.");
    expect(state.href).toBe("/insights");
  });

  it("says led by when the category is under half of the change", () => {
    const state = ready({
      direction: "DOWN",
      change: -200000,
      category: { id: "eating-out", name: "Eating out" },
      categoryChange: -60000,
      isMainCause: false,
    });

    expect(state.headline).toBe(
      "You spent R2\u00A0000 less than by this point last month, led by eating out",
    );
    expect(state.detail).toBe("Eating out went down by R600.");
  });

  it("says about the same and names no category for a small change", () => {
    const state = ready({
      direction: "SAME",
      change: 1000,
      category: null,
      categoryChange: null,
      isMainCause: false,
    });

    expect(state.headline).toBe(
      "You spent about the same as by this point last month",
    );
    expect(state.detail).toBeNull();
  });

  it("compares a whole month with the month before by name", () => {
    const state = ready(GROCERIES_UP, {
      month: "2026-11",
      range: { from: "2026-11-01", to: "2026-11-30" },
      comparisonRange: { from: "2026-10-01", to: "2026-10-31" },
    });

    expect(state.headline).toBe(
      "You spent R1\u00A0520 more than in October 2026, mostly on groceries",
    );
  });

  it("compares a longer range with the period before it", () => {
    const state = ready(GROCERIES_UP, {
      month: null,
      range: { from: "2026-09-01", to: "2026-11-30" },
      comparisonRange: { from: "2026-06-01", to: "2026-08-31" },
    });

    expect(state.headline).toBe(
      "You spent R1\u00A0520 more than in the period before, mostly on groceries",
    );
  });

  it("names the largest category when there is nothing to compare with", () => {
    const state = ready(
      {
        direction: null,
        change: null,
        category: GROCERIES,
        categoryChange: null,
        isMainCause: false,
      },
      { ...DECEMBER_SO_FAR, comparisonRange: null },
    );

    expect(state.direction).toBeNull();
    expect(state.headline).toBe("You spent the most on groceries");
    expect(state.detail).toBe(
      "There's no earlier spending to compare this period with.",
    );
  });

  it("links to Insights for the same period", () => {
    const state = buildMainInsightState(
      result({
        insight: insight(GROCERIES_UP),
        period: { range: "LAST_3_MONTHS" },
      }),
    );

    expect(state.status === "ready" && state.href).toBe(
      "/insights?range=last-3-months",
    );
  });

  it("is empty when nothing was spent", () => {
    expect(buildMainInsightState(result({ insight: insight(null) }))).toEqual({
      status: "empty",
    });
  });

  it("is loading until the first answer", () => {
    expect(buildMainInsightState(result({}))).toEqual({ status: "loading" });
  });

  it("offers a retry when the comparison fails", () => {
    const retry = vi.fn();
    const state = buildMainInsightState(
      result({ error: new Error("Network down"), retry }),
    );

    expect(state).toEqual({ status: "error", onRetry: retry });
  });

  it("leaves a period outside the data to the period control", () => {
    const error = new CombinedGraphQLErrors({
      errors: [{ message: "Bad", extensions: { code: "BAD_USER_INPUT" } }],
    });

    expect(buildMainInsightState(result({ error }))).toEqual({
      status: "bad-period",
    });
  });
});
