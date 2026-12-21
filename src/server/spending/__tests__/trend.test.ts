import { describe, expect, it } from "vitest";
import { addDays } from "@/utils/dates";
import { buildTrendBuckets, getSpendingTrend } from "../trend";
import { buildTransaction, createFakeSource } from "./fake-source";

const CUSTOMER = "cus_1";

describe("granularity", () => {
  it.each([
    ["1 day", "2026-12-01", "2026-12-01", "DAY", 1],
    ["31 days", "2026-12-01", "2026-12-31", "DAY", 31],
    ["29 days in a leap February", "2024-02-01", "2024-02-29", "DAY", 29],
    // Thu 1 Jan 2026 to Sun 1 Feb: Thursday to Sunday, then four full weeks.
    ["32 days", "2026-01-01", "2026-02-01", "WEEK", 5],
    // Mon 1 Jun to Sun 30 Aug 2026 is 91 days, plus Mon 31 Aug.
    ["92 days", "2026-06-01", "2026-08-31", "WEEK", 14],
    ["93 days", "2026-06-01", "2026-09-01", "MONTH", 4],
    ["12 months", "2025-12-01", "2026-11-30", "MONTH", 12],
  ])("%s", (_label, from, to, granularity, count) => {
    const trend = buildTrendBuckets({ from, to });

    expect(trend.granularity).toBe(granularity);
    expect(trend.buckets).toHaveLength(count);
  });
});

describe("buckets", () => {
  it("are single days for a daily trend", () => {
    const { buckets } = buildTrendBuckets({
      from: "2024-02-27",
      to: "2024-03-01",
    });

    expect(buckets).toEqual([
      { from: "2024-02-27", to: "2024-02-27" },
      { from: "2024-02-28", to: "2024-02-28" },
      { from: "2024-02-29", to: "2024-02-29" },
      { from: "2024-03-01", to: "2024-03-01" },
    ]);
  });

  it("run Monday to Sunday, cut to the range when it starts mid-week", () => {
    // Wed 1 Jul 2026 to Fri 7 Aug 2026: 38 days.
    const { granularity, buckets } = buildTrendBuckets({
      from: "2026-07-01",
      to: "2026-08-07",
    });

    expect(granularity).toBe("WEEK");
    expect(buckets[0]).toEqual({ from: "2026-07-01", to: "2026-07-05" });
    expect(buckets[1]).toEqual({ from: "2026-07-06", to: "2026-07-12" });
    expect(buckets.at(-1)).toEqual({ from: "2026-08-03", to: "2026-08-07" });
  });

  it("are calendar months, cut to the range's edges", () => {
    const { buckets } = buildTrendBuckets({
      from: "2026-01-15",
      to: "2026-05-10",
    });

    expect(buckets).toEqual([
      { from: "2026-01-15", to: "2026-01-31" },
      { from: "2026-02-01", to: "2026-02-28" },
      { from: "2026-03-01", to: "2026-03-31" },
      { from: "2026-04-01", to: "2026-04-30" },
      { from: "2026-05-01", to: "2026-05-10" },
    ]);
  });

  it("cover the range without gaps or overlaps, oldest first", () => {
    for (const range of [
      { from: "2026-01-01", to: "2026-01-31" },
      { from: "2026-07-01", to: "2026-09-30" },
      { from: "2024-11-13", to: "2026-12-17" },
    ]) {
      const { buckets } = buildTrendBuckets(range);
      expect(buckets[0].from).toBe(range.from);
      expect(buckets.at(-1)?.to).toBe(range.to);
      buckets.slice(1).forEach((bucket, index) => {
        expect(bucket.from).toBe(addDays(buckets[index].to, 1));
        expect(bucket.from <= bucket.to).toBe(true);
      });
    }
  });
});

describe("getSpendingTrend", () => {
  it("adds counted spending to its bucket and shows empty buckets as zero", async () => {
    const { source } = createFakeSource([
      buildTransaction("2026-12-01", 100),
      buildTransaction("2026-12-01", 200, {
        status: "PENDING",
        postedOn: null,
      }),
      buildTransaction("2026-12-01", 400, { status: "DECLINED" }),
      buildTransaction("2026-12-03", 800, { direction: "CREDIT" }),
      buildTransaction("2026-12-03", 1_600, { type: "TRANSFER" }),
    ]);

    const trend = await getSpendingTrend(source, CUSTOMER, {
      from: "2026-12-01",
      to: "2026-12-03",
    });

    expect(trend).toEqual({
      granularity: "DAY",
      points: [
        { from: "2026-12-01", to: "2026-12-01", spentCents: 300 },
        { from: "2026-12-02", to: "2026-12-02", spentCents: 0 },
        { from: "2026-12-03", to: "2026-12-03", spentCents: 1_600 },
      ],
    });
  });

  it("puts spending on a week's edges in the right week", async () => {
    const { source } = createFakeSource([
      buildTransaction("2026-07-05", 1), // Sunday
      buildTransaction("2026-07-06", 10), // Monday
      buildTransaction("2026-08-07", 100), // last day
    ]);

    const { points } = await getSpendingTrend(source, CUSTOMER, {
      from: "2026-07-01",
      to: "2026-08-07",
    });

    expect(points[0].spentCents).toBe(1);
    expect(points[1].spentCents).toBe(10);
    expect(points.at(-1)?.spentCents).toBe(100);
  });

  it("is all zero when nothing was spent", async () => {
    const { source } = createFakeSource([]);

    const { points } = await getSpendingTrend(source, CUSTOMER, {
      from: "2025-12-01",
      to: "2026-11-30",
    });

    expect(points).toHaveLength(12);
    expect(points.every((point) => point.spentCents === 0)).toBe(true);
  });
});
