import { describe, expect, it } from "vitest";
import {
  buildPageHref,
  buildTransactionsVariables,
  parseTransactionParams,
} from "../utils/transaction-params";

const parse = (search: string) =>
  parseTransactionParams(new URLSearchParams(search));

describe("parseTransactionParams", () => {
  it("reads the period, type, category and cursors", () => {
    expect(
      parse("month=2026-11&type=out&category=fees&after=abc&before=xyz"),
    ).toEqual({
      period: { month: "2026-11" },
      direction: "DEBIT",
      categoryId: "fees",
      after: "abc",
      before: "xyz",
    });
  });

  it("maps money in to credits and ignores an unknown type", () => {
    expect(parse("type=in").direction).toBe("CREDIT");
    expect(parse("type=sideways").direction).toBeUndefined();
    expect(parse("type=toString").direction).toBeUndefined();
  });

  it("has no period or filters by default", () => {
    expect(parse("")).toEqual({
      period: null,
      direction: undefined,
      categoryId: undefined,
      after: undefined,
      before: undefined,
    });
  });
});

describe("buildTransactionsVariables", () => {
  it("asks for the first 25 by default", () => {
    expect(buildTransactionsVariables(parse(""))).toEqual({ first: 25 });
  });

  it("pages forward from the after cursor", () => {
    expect(buildTransactionsVariables(parse("after=abc"))).toEqual({
      first: 25,
      after: "abc",
    });
  });

  it("pages back from the before cursor", () => {
    expect(buildTransactionsVariables(parse("after=a&before=b"))).toEqual({
      last: 25,
      before: "b",
    });
  });

  it("sends the period and filters", () => {
    expect(
      buildTransactionsVariables(
        parse("range=last-3-months&type=in&category=income"),
      ),
    ).toEqual({
      period: { range: "LAST_3_MONTHS" },
      filter: { direction: "CREDIT", categoryId: "income" },
      first: 25,
    });
  });
});

describe("buildPageHref", () => {
  it("sets one cursor and keeps the other params", () => {
    const current = new URLSearchParams("month=2026-11&before=old&type=out");
    expect(buildPageHref(current, { after: "next" })).toBe(
      "/transactions?month=2026-11&type=out&after=next",
    );
    expect(buildPageHref(current, { before: "prev" })).toBe(
      "/transactions?month=2026-11&type=out&before=prev",
    );
  });
});
