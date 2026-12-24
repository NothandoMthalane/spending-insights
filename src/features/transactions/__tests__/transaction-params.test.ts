import { describe, expect, it } from "vitest";
import {
  buildFilterHref,
  buildPageHref,
  buildTransactionsVariables,
  parseTransactionParams,
} from "../utils/transaction-params";

const parse = (search: string) =>
  parseTransactionParams(new URLSearchParams(search));

describe("parseTransactionParams", () => {
  it("reads the period, type, category and cursors", () => {
    expect(
      parse(
        "month=2026-11&type=out&category=fees&q=%20Spar%20&after=abc&before=xyz",
      ),
    ).toEqual({
      period: { month: "2026-11" },
      direction: "DEBIT",
      categoryId: "fees",
      search: "Spar",
      sort: "date-desc",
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
      search: undefined,
      sort: "date-desc",
      after: undefined,
      before: undefined,
    });
  });

  it("reads the sort and ignores an unknown one", () => {
    expect(parse("sort=amount-asc").sort).toBe("amount-asc");
    expect(parse("sort=sideways").sort).toBe("date-desc");
    expect(parse("sort=toString").sort).toBe("date-desc");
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

  it("sends a sort only when it is not the default", () => {
    expect(buildTransactionsVariables(parse("sort=date-desc"))).toEqual({
      first: 25,
    });
    expect(buildTransactionsVariables(parse("sort=amount-asc"))).toEqual({
      sort: { field: "AMOUNT", direction: "ASC" },
      first: 25,
    });
  });

  it("sends the period and filters", () => {
    expect(
      buildTransactionsVariables(
        parse("range=last-3-months&type=in&category=income&q=acme"),
      ),
    ).toEqual({
      period: { range: "LAST_3_MONTHS" },
      filter: { direction: "CREDIT", categoryId: "income", search: "acme" },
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

describe("buildFilterHref", () => {
  it("sets a param, drops the cursors and keeps the other params", () => {
    const current = new URLSearchParams(
      "month=2026-11&after=old&before=older&type=out",
    );
    expect(buildFilterHref(current, "sort", "amount-asc")).toBe(
      "/transactions?month=2026-11&type=out&sort=amount-asc",
    );
  });

  it("removes a param when the value is empty", () => {
    const current = new URLSearchParams("type=out&month=2026-11");
    expect(buildFilterHref(current, "type", null)).toBe(
      "/transactions?month=2026-11",
    );
    expect(buildFilterHref(new URLSearchParams("type=out"), "type", null)).toBe(
      "/transactions",
    );
  });
});
