import { describe, expect, it } from "vitest";
import { formatInitials } from "../utils/initials";

describe("formatInitials", () => {
  it("takes the first letters of the first and last names", () => {
    expect(formatInitials("Jade Smith")).toBe("JS");
  });

  it("skips middle names and particles", () => {
    expect(formatInitials("Pieter van der Merwe")).toBe("PM");
  });

  it("uses one letter for a single name", () => {
    expect(formatInitials("Lerato")).toBe("L");
  });

  it("ignores extra spaces and upper-cases the letters", () => {
    expect(formatInitials("  sipho   dlamini ")).toBe("SD");
  });
});
