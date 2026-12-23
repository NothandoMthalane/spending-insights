import { describe, expect, it } from "vitest";
import { formatMoney, formatMoneyRounded } from "../money";

const NBSP = "\u00A0";

describe("formatMoney", () => {
  it.each([
    [124050, `R1${NBSP}240.50`],
    [0, "R0.00"],
    [5, "R0.05"],
    [-199, "-R1.99"],
    [100_000_000, `R1${NBSP}000${NBSP}000.00`],
    [6_500_000, `R65${NBSP}000.00`],
  ])("formats %i cents as %s", (cents, expected) => {
    expect(formatMoney(cents)).toBe(expected);
  });

  it("rejects amounts that aren't whole cents", () => {
    expect(() => formatMoney(12.5)).toThrow(RangeError);
  });
});

describe("formatMoneyRounded", () => {
  it.each([
    [124000, `R1${NBSP}240`],
    [124049, `R1${NBSP}240`],
    // Half a rand rounds away from zero, the way people round money.
    [124050, `R1${NBSP}241`],
    [0, "R0"],
    [49, "R0"],
    [50, "R1"],
    [-150, "-R2"],
    [-149, "-R1"],
    // A tiny refund rounds to nothing, so it isn't shown as minus zero.
    [-49, "R0"],
    [100_000_000, `R1${NBSP}000${NBSP}000`],
  ])("formats %i cents as %s", (cents, expected) => {
    expect(formatMoneyRounded(cents)).toBe(expected);
  });

  it("rejects amounts that aren't whole cents", () => {
    expect(() => formatMoneyRounded(12.5)).toThrow(RangeError);
  });
});
