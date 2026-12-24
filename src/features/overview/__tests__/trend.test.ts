import { describe, expect, it } from "vitest";

import {
  buildTrendRows,
  buildTrendSummary,
  TREND_TITLES,
} from "../utils/trend";

const NBSP = "\u00A0";

const point = (from: string, to: string, amountCents: number) => ({
  from,
  to,
  spent: { amountCents },
});

describe("buildTrendRows", () => {
  it("labels days by their number on the axis and in full in the table", () => {
    expect(
      buildTrendRows("DAY", [
        point("2026-12-01", "2026-12-01", 2668745),
        point("2026-12-02", "2026-12-02", 0),
      ]),
    ).toEqual([
      {
        from: "2026-12-01",
        to: "2026-12-01",
        axisLabel: "1",
        label: "1 Dec 2026",
        spentCents: 2668745,
        highest: true,
      },
      {
        from: "2026-12-02",
        to: "2026-12-02",
        axisLabel: "2",
        label: "2 Dec 2026",
        spentCents: 0,
        highest: false,
      },
    ]);
  });

  it("labels weeks by their start on the axis and their dates in the table", () => {
    expect(
      buildTrendRows("WEEK", [point("2026-09-28", "2026-10-04", 150000)]),
    ).toEqual([
      {
        from: "2026-09-28",
        to: "2026-10-04",
        axisLabel: "28 Sep",
        label: "28 Sep 2026 to 4 Oct 2026",
        spentCents: 150000,
        highest: true,
      },
    ]);
  });

  it("labels whole months by name, and cut months by their dates", () => {
    expect(
      buildTrendRows("MONTH", [
        point("2025-12-01", "2025-12-31", 4707000),
        point("2026-01-01", "2026-01-31", 4584000),
        point("2026-02-01", "2026-02-12", 1200000),
      ]).map(({ axisLabel, label }) => [axisLabel, label]),
    ).toEqual([
      ["Dec", "December 2025"],
      ["Jan", "January 2026"],
      ["Feb", "1 Feb 2026 to 12 Feb 2026"],
    ]);
  });

  it("marks every row that ties for the highest spend", () => {
    expect(
      buildTrendRows("DAY", [
        point("2026-12-01", "2026-12-01", 500),
        point("2026-12-02", "2026-12-02", 900),
        point("2026-12-03", "2026-12-03", 900),
      ]).map((row) => row.highest),
    ).toEqual([false, true, true]);
  });

  it("marks nothing when nothing was spent", () => {
    expect(
      buildTrendRows("DAY", [
        point("2026-12-01", "2026-12-01", 0),
        point("2026-12-02", "2026-12-02", 0),
      ]).map((row) => row.highest),
    ).toEqual([false, false]);
  });
});

describe("buildTrendSummary", () => {
  it("names the chart, its dates and the highest point", () => {
    const rows = buildTrendRows("DAY", [
      point("2026-12-01", "2026-12-01", 2668745),
      point("2026-12-02", "2026-12-02", 90995),
      point("2026-12-03", "2026-12-03", 212580),
    ]);
    expect(buildTrendSummary("DAY", rows)).toBe(
      `Spending by day, 1 Dec 2026 to 3 Dec 2026. Highest: 1 Dec 2026, R26${NBSP}687.`,
    );
  });

  it("uses the bucket's full label for weeks", () => {
    const rows = buildTrendRows("WEEK", [
      point("2026-09-01", "2026-09-06", 100),
      point("2026-09-07", "2026-09-13", 50000),
    ]);
    expect(buildTrendSummary("WEEK", rows)).toBe(
      "Spending by week, 1 Sep 2026 to 13 Sep 2026. Highest: 7 Sep 2026 to 13 Sep 2026, R500.",
    );
  });
});

describe("TREND_TITLES", () => {
  it("has a title for every granularity", () => {
    expect(TREND_TITLES).toEqual({
      DAY: "Spending by day",
      WEEK: "Spending by week",
      MONTH: "Spending by month",
    });
  });
});
