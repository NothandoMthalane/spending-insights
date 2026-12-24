import { describe, expect, it } from "vitest";
import {
  buildBackHref,
  buildDetailsHref,
} from "../utils/transaction-back-href";

describe("buildDetailsHref", () => {
  it("links to the transaction", () => {
    expect(buildDetailsHref("t1", "")).toBe("/transactions/t1");
  });

  it("carries the list's query string", () => {
    expect(buildDetailsHref("t1", "month=2026-11&type=out")).toBe(
      "/transactions/t1?from=%2Ftransactions%3Fmonth%3D2026-11%26type%3Dout",
    );
  });
});

describe("buildBackHref", () => {
  it("returns to the list with its filters", () => {
    expect(buildBackHref("/transactions?month=2026-11&type=out")).toBe(
      "/transactions?month=2026-11&type=out",
    );
  });

  it("falls back to the list when there is nothing to return to", () => {
    expect(buildBackHref(null)).toBe("/transactions");
    expect(buildBackHref("")).toBe("/transactions");
  });

  it.each([
    "https://evil.example/transactions",
    "//evil.example",
    "/\\evil.example",
    "/overview",
    "/transactionsx",
    "/transactions/t2",
    "javascript:alert(1)",
  ])("never follows %s", (from) => {
    expect(buildBackHref(from)).toBe("/transactions");
  });
});
