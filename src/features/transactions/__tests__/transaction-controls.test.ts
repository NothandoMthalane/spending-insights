import { describe, expect, it } from "vitest";
import { buildTransactionControls } from "../utils/transaction-controls";

const build = (search: string) =>
  buildTransactionControls(new URLSearchParams(search));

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
