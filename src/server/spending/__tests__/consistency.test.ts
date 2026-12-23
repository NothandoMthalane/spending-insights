import { describe, expect, it } from "vitest";
import type { Transaction } from "@/server/transaction-source/types";
import { addDays, countDays } from "@/utils/dates";
import { resolvePeriod, type PeriodInput } from "../periods";
import { getSpendingInsights } from "../insights";
import { getSpendingSummary } from "../summary";
import { getSpendingTrend } from "../trend";
import { buildTransaction, CATEGORIES, createFakeSource } from "./fake-source";

const AVAILABLE = { from: "2024-12-01", to: "2026-12-17" };
const TODAY = "2026-12-17";

// Two years of varied activity: several payments a day, some declined or
// pending, a salary each month, and payments late at night that fall on the
// next day in Johannesburg.
function buildHistory(): Transaction[] {
  const history: Transaction[] = [];
  const days = countDays(AVAILABLE.from, AVAILABLE.to);
  for (let index = 0; index < days; index += 1) {
    const date = addDays(AVAILABLE.from, index);
    history.push(
      buildTransaction(date, 1_000 + ((index * 7_919) % 50_000), {
        categoryId: CATEGORIES[index % 4].id,
      }),
    );
    if (index % 3 === 0) {
      history.push(
        buildTransaction(date, 333 + index, {
          occurredAt: `${addDays(date, -1)}T22:30:00Z`,
        }),
      );
    }
    if (index % 5 === 0) {
      history.push(buildTransaction(date, 99_999, { status: "DECLINED" }));
    }
    if (index % 11 === 0) {
      history.push(buildTransaction(date, 2_222, { status: "PENDING" }));
    }
    if (date.endsWith("-25")) {
      history.push(
        buildTransaction(date, 3_000_000, {
          direction: "CREDIT",
          type: "SALARY",
        }),
      );
    }
  }
  return history;
}

describe("trend points add up to the summary total", () => {
  const { source } = createFakeSource(buildHistory());

  it.each<[string, PeriodInput]>([
    ["the current month", { month: "2026-12" }],
    ["a past month", { month: "2026-02" }],
    ["the last 3 months", { range: "LAST_3_MONTHS" }],
    ["the last 12 months", { range: "LAST_12_MONTHS" }],
    ["a custom range", { custom: { from: "2025-03-13", to: "2025-05-02" } }],
    [
      "a long custom range",
      { custom: { from: "2024-11-20", to: "2026-12-31" } },
    ],
  ])("for %s", async (_label, input) => {
    const { range } = resolvePeriod(input, AVAILABLE, TODAY);

    const [summary, trend] = await Promise.all([
      getSpendingSummary(
        source,
        "cus_1",
        resolvePeriod(input, AVAILABLE, TODAY),
      ),
      getSpendingTrend(source, "cus_1", range),
    ]);

    const trendTotal = trend.points.reduce(
      (sum, point) => sum + point.spentCents,
      0,
    );
    expect(summary.totalSpentCents).toBeGreaterThan(0);
    expect(trendTotal).toBe(summary.totalSpentCents);
  });
});

describe("category totals add up to the summary total", () => {
  const { source } = createFakeSource(buildHistory());

  it.each<[string, PeriodInput]>([
    ["the current month", { month: "2026-12" }],
    ["the last 12 months", { range: "LAST_12_MONTHS" }],
    ["a custom range", { custom: { from: "2025-03-13", to: "2025-05-02" } }],
  ])("for %s", async (_label, input) => {
    const period = resolvePeriod(input, AVAILABLE, TODAY);

    const [summary, insights] = await Promise.all([
      getSpendingSummary(source, "cus_1", period),
      getSpendingInsights(source, "cus_1", period),
    ]);

    const categoryTotal = insights.categories.reduce(
      (sum, item) => sum + item.spentCents,
      0,
    );
    const paymentCount = insights.categories.reduce(
      (sum, item) => sum + item.paymentCount,
      0,
    );
    expect(insights.categories.length).toBeGreaterThan(1);
    expect(categoryTotal).toBe(summary.totalSpentCents);
    expect(paymentCount).toBe(summary.paymentCount);
  });
});
