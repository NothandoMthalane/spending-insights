import { describe, expect, it } from "vitest";
import { buildPeriodSearch, parsePeriodParams } from "../period-params";

const parse = (search: string) =>
  parsePeriodParams(new URLSearchParams(search));

describe("parsePeriodParams", () => {
  it("returns null when the URL has no period, so the server picks the default", () => {
    expect(parse("")).toBeNull();
    expect(parse("?q=coffee")).toBeNull();
  });

  it("reads a month", () => {
    expect(parse("?month=2026-11")).toEqual({ month: "2026-11" });
  });

  it("reads the range presets", () => {
    expect(parse("?range=last-3-months")).toEqual({ range: "LAST_3_MONTHS" });
    expect(parse("?range=last-12-months")).toEqual({
      range: "LAST_12_MONTHS",
    });
  });

  it("prefers a range over a month", () => {
    expect(parse("?month=2026-11&range=last-3-months")).toEqual({
      range: "LAST_3_MONTHS",
    });
  });

  it("falls back to the default for a malformed month", () => {
    expect(parse("?month=2026-13")).toBeNull();
    expect(parse("?month=nov")).toBeNull();
    expect(parse("?month=")).toBeNull();
  });

  it("falls back to the default for an unknown range, even with a valid month", () => {
    expect(parse("?range=last-6-months&month=2026-11")).toBeNull();
    expect(parse("?range=LAST_3_MONTHS")).toBeNull();
  });

  it("ignores custom dates", () => {
    expect(parse("?from=2026-11-01&to=2026-11-30")).toBeNull();
  });
});

describe("buildPeriodSearch", () => {
  const current = (search: string) => new URLSearchParams(search);

  it("sets a month", () => {
    expect(buildPeriodSearch(current(""), { month: "2026-11" })).toBe(
      "?month=2026-11",
    );
  });

  it("sets a range in its URL form", () => {
    expect(buildPeriodSearch(current(""), { range: "LAST_12_MONTHS" })).toBe(
      "?range=last-12-months",
    );
  });

  it("replaces every other period param and keeps the rest", () => {
    expect(
      buildPeriodSearch(
        current("?q=coffee&range=last-3-months&month=2026-10&from=x&to=y"),
        { month: "2026-11" },
      ),
    ).toBe("?q=coffee&month=2026-11");
  });

  it("clears the period for the default", () => {
    expect(buildPeriodSearch(current("?month=2026-11&q=coffee"), null)).toBe(
      "?q=coffee",
    );
    expect(buildPeriodSearch(current("?month=2026-11"), null)).toBe("");
  });

  it("does not change the params it was given", () => {
    const params = current("?month=2026-10");
    buildPeriodSearch(params, { month: "2026-11" });
    expect(params.toString()).toBe("month=2026-10");
  });
});
