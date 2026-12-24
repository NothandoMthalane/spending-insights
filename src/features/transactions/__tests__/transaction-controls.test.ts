import { describe, expect, it } from "vitest";
import {
  buildClearFiltersHref,
  buildSearchHref,
  buildTransactionControls,
} from "../utils/transaction-controls";

const CATEGORIES = [
  { id: "groceries", name: "Groceries" },
  { id: "fees", name: "Fees" },
];

const build = (search: string) =>
  buildTransactionControls(new URLSearchParams(search), CATEGORIES);

describe("buildTransactionControls", () => {
  it("marks All as current by default", () => {
    const { tabs } = build("month=2026-11");
    expect(tabs).toEqual([
      { label: "All", href: "/transactions?month=2026-11", current: true },
      {
        label: "Money in",
        href: "/transactions?month=2026-11&type=in",
        current: false,
      },
      {
        label: "Money out",
        href: "/transactions?month=2026-11&type=out",
        current: false,
      },
    ]);
  });

  it("marks the chosen tab and sends each tab to the first page", () => {
    const { tabs } = build("type=out&after=abc&sort=amount-desc");
    expect(tabs.find((tab) => tab.current)?.label).toBe("Money out");
    expect(tabs[0].href).toBe("/transactions?sort=amount-desc");
  });

  it("offers a sort by date and by amount, each way, from the first page", () => {
    const { sort } = build("type=in&after=abc");
    expect(sort.options).toEqual([
      { label: "Newest first", href: "/transactions?type=in" },
      { label: "Oldest first", href: "/transactions?type=in&sort=date-asc" },
      {
        label: "Highest amount",
        href: "/transactions?type=in&sort=amount-desc",
      },
      { label: "Lowest amount", href: "/transactions?type=in&sort=amount-asc" },
    ]);
  });

  it("selects the option for the chosen sort", () => {
    expect(build("").sort.selectedHref).toBe("/transactions");
    expect(build("type=in&sort=amount-asc").sort.selectedHref).toBe(
      "/transactions?type=in&sort=amount-asc",
    );
  });
});

describe("category options", () => {
  it("offers every category plus all, each from the first page", () => {
    expect(build("month=2026-11&after=abc").category.options).toEqual([
      { label: "All categories", href: "/transactions?month=2026-11" },
      {
        label: "Groceries",
        href: "/transactions?month=2026-11&category=groceries",
      },
      { label: "Fees", href: "/transactions?month=2026-11&category=fees" },
    ]);
  });

  it("selects the category from the URL, or all", () => {
    expect(build("category=fees&type=out").category.selectedHref).toBe(
      "/transactions?category=fees&type=out",
    );
    expect(build("type=out").category.selectedHref).toBe(
      "/transactions?type=out",
    );
    expect(build("category=nope").category.selectedHref).toBe("/transactions");
  });
});

describe("buildSearchHref", () => {
  it("sets q, trimmed, from the first page, and keeps other params", () => {
    const current = new URLSearchParams("month=2026-11&after=abc");
    expect(buildSearchHref(current, "  woolies ")).toBe(
      "/transactions?month=2026-11&q=woolies",
    );
  });

  it("removes q when the text is blank", () => {
    const current = new URLSearchParams("q=old&type=out");
    expect(buildSearchHref(current, "   ")).toBe("/transactions?type=out");
  });
});

describe("buildClearFiltersHref", () => {
  it("is null when nothing is filtered", () => {
    expect(
      buildClearFiltersHref(new URLSearchParams("month=2026-11&sort=date-asc")),
    ).toBeNull();
  });

  it("drops the tab, category, search and cursors but keeps period and sort", () => {
    expect(
      buildClearFiltersHref(
        new URLSearchParams(
          "month=2026-11&type=out&category=fees&q=a&sort=date-asc&after=x",
        ),
      ),
    ).toBe("/transactions?month=2026-11&sort=date-asc");
  });

  it("clears a search on its own", () => {
    expect(buildClearFiltersHref(new URLSearchParams("q=a"))).toBe(
      "/transactions",
    );
  });
});
