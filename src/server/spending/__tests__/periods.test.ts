import { describe, expect, it } from "vitest";
import { hasErrorCode } from "@/utils/errors";
import { resolvePeriod } from "../periods";

const AVAILABLE = { from: "2025-01-01", to: "2026-12-21" };
const TODAY = "2026-12-21";

describe("default period", () => {
  it("is the current month from the 8th", () => {
    expect(resolvePeriod(null, AVAILABLE, "2026-12-08")).toEqual({
      month: "2026-12",
      range: { from: "2026-12-01", to: "2026-12-08" },
      comparisonRange: { from: "2026-11-01", to: "2026-11-08" },
    });
  });

  it("is last month up to and including the 7th", () => {
    const period = resolvePeriod(undefined, AVAILABLE, "2026-12-07");
    expect(period.month).toBe("2026-11");
    expect(period.range).toEqual({ from: "2026-11-01", to: "2026-11-30" });
    expect(period.comparisonRange).toEqual({
      from: "2026-10-01",
      to: "2026-10-31",
    });
  });

  it("goes back across the year end", () => {
    expect(resolvePeriod({}, AVAILABLE, "2027-01-03").month).toBe("2026-12");
  });
});

describe("invalid period", () => {
  it.each([
    ["a bad month", { month: "2026-13" }],
    ["text", { month: "last month" }],
    ["month zero", { month: "2026-00" }],
    [
      "a reversed custom range",
      { custom: { from: "2026-12-10", to: "2026-12-01" } },
    ],
    [
      "an impossible date",
      { custom: { from: "2026-02-30", to: "2026-03-05" } },
    ],
    ["an unknown preset", { range: "LAST_5_MONTHS" as "LAST_3_MONTHS" }],
    ["two fields", { month: "2026-10", range: "LAST_3_MONTHS" as const }],
  ])("is rejected for %s", (_label, input) => {
    expect.assertions(1);
    try {
      resolvePeriod(input, AVAILABLE, TODAY);
    } catch (error) {
      expect(hasErrorCode(error, "INVALID_PERIOD")).toBe(true);
    }
  });
});

describe("month", () => {
  it("covers the 1st up to today for the current month", () => {
    const period = resolvePeriod({ month: "2026-12" }, AVAILABLE, TODAY);
    expect(period.range).toEqual({ from: "2026-12-01", to: "2026-12-21" });
    expect(period.comparisonRange).toEqual({
      from: "2026-11-01",
      to: "2026-11-21",
    });
  });

  it("uses the last day of a shorter month for the comparison", () => {
    const period = resolvePeriod({ month: "2026-03" }, AVAILABLE, "2026-03-31");
    expect(period.comparisonRange).toEqual({
      from: "2026-02-01",
      to: "2026-02-28",
    });
  });

  it("uses 29 February in a leap year", () => {
    const available = { from: "2027-01-01", to: "2028-03-30" };
    const period = resolvePeriod({ month: "2028-03" }, available, "2028-03-30");
    expect(period.comparisonRange).toEqual({
      from: "2028-02-01",
      to: "2028-02-29",
    });
  });

  it("uses 28 February when the year is not a leap year", () => {
    const available = { from: "2026-01-01", to: "2027-03-30" };
    const period = resolvePeriod({ month: "2027-03" }, available, "2027-03-30");
    expect(period.comparisonRange?.to).toBe("2027-02-28");
  });

  it("covers a full past month and compares it with the month before", () => {
    const period = resolvePeriod(
      { month: "2028-02" },
      { from: "2027-01-01", to: "2028-06-30" },
      "2028-06-30",
    );
    expect(period.range).toEqual({ from: "2028-02-01", to: "2028-02-29" });
    expect(period.comparisonRange).toEqual({
      from: "2028-01-01",
      to: "2028-01-31",
    });
  });

  it("compares January with the December before", () => {
    const period = resolvePeriod({ month: "2026-01" }, AVAILABLE, TODAY);
    expect(period.comparisonRange).toEqual({
      from: "2025-12-01",
      to: "2025-12-31",
    });
  });
});

describe("last 3 and 12 months", () => {
  it("covers the 3 full months before this one", () => {
    const period = resolvePeriod({ range: "LAST_3_MONTHS" }, AVAILABLE, TODAY);
    expect(period.month).toBeNull();
    expect(period.range).toEqual({ from: "2026-09-01", to: "2026-11-30" });
    expect(period.comparisonRange).toEqual({
      from: "2026-06-01",
      to: "2026-08-31",
    });
  });

  it("crosses the year end", () => {
    const period = resolvePeriod(
      { range: "LAST_3_MONTHS" },
      AVAILABLE,
      "2026-01-15",
    );
    expect(period.range).toEqual({ from: "2025-10-01", to: "2025-12-31" });
  });

  it("covers the 12 full months before this one", () => {
    const period = resolvePeriod(
      { range: "LAST_12_MONTHS" },
      { from: "2024-01-01", to: TODAY },
      TODAY,
    );
    expect(period.range).toEqual({ from: "2025-12-01", to: "2026-11-30" });
    expect(period.comparisonRange).toEqual({
      from: "2024-12-01",
      to: "2025-11-30",
    });
  });
});

describe("custom range", () => {
  it("compares with the same number of days just before", () => {
    const period = resolvePeriod(
      { custom: { from: "2026-12-10", to: "2026-12-16" } },
      AVAILABLE,
      TODAY,
    );
    expect(period.month).toBeNull();
    expect(period.range).toEqual({ from: "2026-12-10", to: "2026-12-16" });
    expect(period.comparisonRange).toEqual({
      from: "2026-12-03",
      to: "2026-12-09",
    });
  });

  it("counts 29 February in the comparison", () => {
    const period = resolvePeriod(
      { custom: { from: "2028-03-01", to: "2028-03-03" } },
      { from: "2027-01-01", to: "2028-06-30" },
      "2028-06-30",
    );
    expect(period.comparisonRange).toEqual({
      from: "2028-02-27",
      to: "2028-02-29",
    });
  });

  it("allows a single day", () => {
    const period = resolvePeriod(
      { custom: { from: "2026-12-10", to: "2026-12-10" } },
      AVAILABLE,
      TODAY,
    );
    expect(period.comparisonRange).toEqual({
      from: "2026-12-09",
      to: "2026-12-09",
    });
  });
});

describe("data limits", () => {
  const LATE_START = { from: "2026-06-15", to: TODAY };

  it("has no comparison when it would start before the data", () => {
    const period = resolvePeriod({ month: "2026-07" }, LATE_START, TODAY);
    expect(period.comparisonRange).toBeNull();
  });

  it("has a comparison when it starts on the first day of data", () => {
    const period = resolvePeriod(
      { custom: { from: "2026-06-22", to: "2026-06-28" } },
      LATE_START,
      TODAY,
    );
    expect(period.comparisonRange).toEqual({
      from: "2026-06-15",
      to: "2026-06-21",
    });
  });

  it("trims a range that starts before the data", () => {
    const period = resolvePeriod(
      { range: "LAST_12_MONTHS" },
      LATE_START,
      TODAY,
    );
    expect(period.range).toEqual({ from: "2026-06-15", to: "2026-11-30" });
    expect(period.comparisonRange).toBeNull();
  });

  it("trims a custom range that ends in the future", () => {
    const period = resolvePeriod(
      { custom: { from: "2026-12-15", to: "2027-01-10" } },
      AVAILABLE,
      TODAY,
    );
    expect(period.range).toEqual({ from: "2026-12-15", to: "2026-12-21" });
  });

  it("compares a trimmed custom range with the same number of days before", () => {
    const period = resolvePeriod(
      { custom: { from: "2026-12-15", to: "2027-01-10" } },
      AVAILABLE,
      TODAY,
    );
    expect(period.comparisonRange).toEqual({
      from: "2026-12-08",
      to: "2026-12-14",
    });
  });

  it("compares the current month on the last day of data", () => {
    const period = resolvePeriod(
      { month: "2026-12" },
      { from: "2025-01-01", to: "2026-12-15" },
      TODAY,
    );
    expect(period.range).toEqual({ from: "2026-12-01", to: "2026-12-15" });
    expect(period.comparisonRange).toEqual({
      from: "2026-11-01",
      to: "2026-11-15",
    });
  });

  it("compares a past month cut short by the data like for like", () => {
    const period = resolvePeriod(
      { month: "2026-11" },
      { from: "2025-01-01", to: "2026-11-20" },
      TODAY,
    );
    expect(period.range).toEqual({ from: "2026-11-01", to: "2026-11-20" });
    expect(period.comparisonRange).toEqual({
      from: "2026-10-01",
      to: "2026-10-20",
    });
  });

  it("rejects a range entirely before the data", () => {
    expect.assertions(1);
    try {
      resolvePeriod({ month: "2026-01" }, LATE_START, TODAY);
    } catch (error) {
      expect(hasErrorCode(error, "PERIOD_OUT_OF_RANGE")).toBe(true);
    }
  });

  it("rejects a month in the future", () => {
    expect.assertions(1);
    try {
      resolvePeriod({ month: "2027-02" }, AVAILABLE, TODAY);
    } catch (error) {
      expect(hasErrorCode(error, "PERIOD_OUT_OF_RANGE")).toBe(true);
    }
  });
});
