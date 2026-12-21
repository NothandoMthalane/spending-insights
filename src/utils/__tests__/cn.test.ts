import { describe, expect, it } from "vitest";
import { cn } from "../cn";

describe("cn", () => {
  it("merges conflicting Tailwind classes, last wins", () => {
    expect(cn("p-2 text-text", "p-4")).toBe("text-text p-4");
  });

  it("drops falsy values", () => {
    expect(cn("a", false, null, undefined, "", "b")).toBe("a b");
  });

  it("keeps custom font sizes alongside a text colour", () => {
    expect(cn("text-body", "text-text")).toBe("text-body text-text");
    expect(cn("text-h3", "text-up")).toBe("text-h3 text-up");
  });

  it("still lets a later font size replace an earlier one", () => {
    expect(cn("text-h3", "text-small")).toBe("text-small");
  });
});
