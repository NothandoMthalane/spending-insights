import { describe, expect, it } from "vitest";
import { buildMonthOptions } from "../utils/month-options";

describe("buildMonthOptions", () => {
  it("lists 12 months, oldest first, ending with the last month that has data", () => {
    const options = buildMonthOptions({ from: "2025-01-01", to: "2026-12-17" });
    expect(options.map((option) => option.month)).toEqual([
      "2026-01",
      "2026-02",
      "2026-03",
      "2026-04",
      "2026-05",
      "2026-06",
      "2026-07",
      "2026-08",
      "2026-09",
      "2026-10",
      "2026-11",
      "2026-12",
    ]);
  });

  it("labels each month with its short name and year", () => {
    const [first, , last] = buildMonthOptions({
      from: "2025-01-01",
      to: "2027-02-03",
    }).slice(-3);
    expect(first).toMatchObject({ label: "Dec", year: "2026" });
    expect(last).toMatchObject({ label: "Feb", year: "2027" });
  });

  it("disables the months before the data starts", () => {
    const options = buildMonthOptions({ from: "2026-10-15", to: "2026-12-17" });
    expect(
      options
        .filter((option) => !option.disabled)
        .map((option) => option.month),
    ).toEqual(["2026-10", "2026-11", "2026-12"]);
    expect(options).toHaveLength(12);
  });

  it("leaves only the current month for an account that started this month", () => {
    const options = buildMonthOptions({ from: "2026-12-01", to: "2026-12-03" });
    expect(
      options
        .filter((option) => !option.disabled)
        .map((option) => option.month),
    ).toEqual(["2026-12"]);
  });
});
