// @vitest-environment node
import { describe, expect, it } from "vitest";
import { createRandom } from "../random";

const draw = (seed: string) => {
  const random = createRandom(seed);
  return Array.from({ length: 10 }, () => random.next());
};

describe("createRandom", () => {
  it("gives the same sequence for the same seed", () => {
    expect(draw("a")).toEqual(draw("a"));
  });

  it("gives different sequences for different seeds", () => {
    expect(draw("a")).not.toEqual(draw("b"));
  });

  it("keeps next() in [0, 1)", () => {
    const random = createRandom("range");
    for (let i = 0; i < 1000; i++) {
      const value = random.next();
      expect(value).toBeGreaterThanOrEqual(0);
      expect(value).toBeLessThan(1);
    }
  });

  it("keeps int(1, 3) inclusive and in range", () => {
    const random = createRandom("int");
    const seen = new Set<number>();
    for (let i = 0; i < 1000; i++) {
      const value = random.int(1, 3);
      expect(Number.isInteger(value)).toBe(true);
      seen.add(value);
    }
    expect([...seen].sort()).toEqual([1, 2, 3]);
  });

  it("picks an item from the list", () => {
    const random = createRandom("pick");
    const items = ["x", "y", "z"] as const;
    for (let i = 0; i < 50; i++) {
      expect(items).toContain(random.pick(items));
    }
  });
});
