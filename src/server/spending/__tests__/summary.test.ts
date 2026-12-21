import { describe, expect, it } from "vitest";
import type { ResolvedPeriod } from "../periods";
import { getSpendingSummary } from "../summary";
import { buildTransaction, createFakeSource } from "./fake-source";

const CUSTOMER = "cus_1";

const period = (
  from: string,
  to: string,
  comparisonRange: ResolvedPeriod["comparisonRange"] = null,
): ResolvedPeriod => ({ month: null, range: { from, to }, comparisonRange });

describe("totals", () => {
  it("adds debits as spending and credits as income", async () => {
    const { source } = createFakeSource([
      buildTransaction("2026-11-03", 12_345),
      buildTransaction("2026-11-15", 5_000, { type: "TRANSFER" }),
      buildTransaction("2026-11-25", 2_500_000, {
        direction: "CREDIT",
        type: "SALARY",
      }),
    ]);

    const summary = await getSpendingSummary(
      source,
      CUSTOMER,
      period("2026-11-01", "2026-11-30"),
    );

    expect(summary).toMatchObject({
      totalSpentCents: 17_345,
      totalIncomeCents: 2_500_000,
      paymentCount: 2,
    });
  });

  it("counts pending payments and leaves out declined ones", async () => {
    const { source } = createFakeSource([
      buildTransaction("2026-11-03", 1_000, {
        status: "PENDING",
        postedOn: null,
      }),
      buildTransaction("2026-11-04", 9_999, { status: "DECLINED" }),
      buildTransaction("2026-11-05", 7_777, {
        status: "DECLINED",
        direction: "CREDIT",
      }),
    ]);

    const summary = await getSpendingSummary(
      source,
      CUSTOMER,
      period("2026-11-01", "2026-11-30"),
    );

    expect(summary).toMatchObject({
      totalSpentCents: 1_000,
      totalIncomeCents: 0,
      paymentCount: 1,
    });
  });

  it("is zero everywhere when nothing was spent", async () => {
    const { source } = createFakeSource([]);

    const summary = await getSpendingSummary(
      source,
      CUSTOMER,
      period("2026-11-01", "2026-11-30"),
    );

    expect(summary).toMatchObject({
      totalSpentCents: 0,
      totalIncomeCents: 0,
      averageDailySpendCents: 0,
      paymentCount: 0,
    });
  });

  it("includes both ends of the range, at the month end", async () => {
    const { source } = createFakeSource([
      buildTransaction("2026-10-31", 1),
      buildTransaction("2026-11-01", 10),
      buildTransaction("2026-11-30", 100),
      buildTransaction("2026-12-01", 1_000),
    ]);

    const summary = await getSpendingSummary(
      source,
      CUSTOMER,
      period("2026-11-01", "2026-11-30"),
    );

    expect(summary.totalSpentCents).toBe(110);
  });
});

describe("average daily spend", () => {
  it("divides by every day in the range, including days with no spending", async () => {
    const { source } = createFakeSource([
      buildTransaction("2026-11-10", 3_000),
    ]);

    const summary = await getSpendingSummary(
      source,
      CUSTOMER,
      period("2026-11-01", "2026-11-30"),
    );

    expect(summary.averageDailySpendCents).toBe(100);
  });

  it("uses 29 days for February in a leap year", async () => {
    const { source } = createFakeSource([
      buildTransaction("2024-02-29", 2_900),
    ]);

    const summary = await getSpendingSummary(
      source,
      CUSTOMER,
      period("2024-02-01", "2024-02-29"),
    );

    expect(summary.totalSpentCents).toBe(2_900);
    expect(summary.averageDailySpendCents).toBe(100);
  });

  it("is the day's total on the 1st of the month", async () => {
    const { source } = createFakeSource([
      buildTransaction("2026-12-01", 4_321),
    ]);

    const summary = await getSpendingSummary(
      source,
      CUSTOMER,
      period("2026-12-01", "2026-12-01"),
    );

    expect(summary.averageDailySpendCents).toBe(4_321);
  });

  it("rounds to the nearest cent, half up", async () => {
    const { source } = createFakeSource([
      buildTransaction("2026-11-02", 1_000),
      buildTransaction("2026-11-03", 5),
    ]);

    // 1 005 / 30 = 33.5 → 34; 1 000 / 30 = 33.33 → 33.
    const halfUp = await getSpendingSummary(
      source,
      CUSTOMER,
      period("2026-11-01", "2026-11-30"),
    );
    const down = await getSpendingSummary(
      createFakeSource([buildTransaction("2026-11-02", 1_000)]).source,
      CUSTOMER,
      period("2026-11-01", "2026-11-30"),
    );

    expect(halfUp.averageDailySpendCents).toBe(34);
    expect(down.averageDailySpendCents).toBe(33);
  });
});

describe("comparison", () => {
  const NOVEMBER_VS_OCTOBER = period("2026-11-01", "2026-11-30", {
    from: "2026-10-01",
    to: "2026-10-31",
  });

  it("is null when there is no earlier data", async () => {
    const { source, requests } = createFakeSource([
      buildTransaction("2026-11-10", 3_000),
    ]);

    const summary = await getSpendingSummary(
      source,
      CUSTOMER,
      period("2026-11-01", "2026-11-30"),
    );

    expect(await summary.comparison()).toBeNull();
    expect(requests).toEqual([{ from: "2026-11-01", to: "2026-11-30" }]);
  });

  it("gives the earlier total, the change and the percentage", async () => {
    const { source } = createFakeSource([
      buildTransaction("2026-10-10", 8_000),
      buildTransaction("2026-10-11", 9_000, { status: "DECLINED" }),
      buildTransaction("2026-10-12", 50_000, { direction: "CREDIT" }),
      buildTransaction("2026-11-10", 10_000),
    ]);

    const summary = await getSpendingSummary(
      source,
      CUSTOMER,
      NOVEMBER_VS_OCTOBER,
    );

    expect(await summary.comparison()).toEqual({
      previousTotalCents: 8_000,
      changeCents: 2_000,
      changePercent: 25,
    });
  });

  it("gives a negative change when spending fell", async () => {
    const { source } = createFakeSource([
      buildTransaction("2026-10-10", 3_000),
      buildTransaction("2026-11-10", 1_000),
    ]);

    const summary = await getSpendingSummary(
      source,
      CUSTOMER,
      NOVEMBER_VS_OCTOBER,
    );

    const comparison = await summary.comparison();
    expect(comparison?.changeCents).toBe(-2_000);
    expect(comparison?.changePercent).toBeCloseTo(-66.6667, 4);
  });

  it("leaves out the percentage when nothing was spent before", async () => {
    const { source } = createFakeSource([
      buildTransaction("2026-11-10", 1_000),
    ]);

    const summary = await getSpendingSummary(
      source,
      CUSTOMER,
      NOVEMBER_VS_OCTOBER,
    );

    expect(await summary.comparison()).toEqual({
      previousTotalCents: 0,
      changeCents: 1_000,
      changePercent: null,
    });
  });

  it("reads the comparison range only when asked, and only once", async () => {
    const { source, requests } = createFakeSource([]);

    const summary = await getSpendingSummary(
      source,
      CUSTOMER,
      NOVEMBER_VS_OCTOBER,
    );
    expect(requests).toEqual([{ from: "2026-11-01", to: "2026-11-30" }]);

    await Promise.all([summary.comparison(), summary.comparison()]);
    expect(requests).toEqual([
      { from: "2026-11-01", to: "2026-11-30" },
      { from: "2026-10-01", to: "2026-10-31" },
    ]);
  });
});
