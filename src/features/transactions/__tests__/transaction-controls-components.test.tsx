import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { TransactionControls } from "../components/transaction-controls";
import { TransactionSearch } from "../components/transaction-search";
import { TransactionSelect } from "../components/transaction-select";
import { TransactionTabs } from "../components/transaction-tabs";
import type { TransactionControls as Controls } from "../types";

const controls: Controls = {
  category: {
    selectedHref: "/transactions",
    options: [
      { label: "All categories", href: "/transactions" },
      { label: "Fees", href: "/transactions?category=fees" },
    ],
  },
  tabs: [
    { label: "All", href: "/transactions", current: false },
    { label: "Money in", href: "/transactions?type=in", current: true },
    { label: "Money out", href: "/transactions?type=out", current: false },
  ],
  sort: {
    selectedHref: "/transactions",
    options: [
      { label: "Newest first", href: "/transactions" },
      { label: "Lowest amount", href: "/transactions?sort=amount-asc" },
    ],
  },
};

describe("TransactionTabs", () => {
  it("links each tab and marks only the current one", () => {
    render(<TransactionTabs tabs={controls.tabs} />);

    const links = screen.getAllByRole("link");
    expect(links.map((link) => link.getAttribute("aria-current"))).toEqual([
      null,
      "page",
      null,
    ]);
    expect(links[2].getAttribute("href")).toBe("/transactions?type=out");
  });
});

describe("TransactionSelect", () => {
  it("is a labelled select that reports the chosen href", () => {
    const onSelect = vi.fn();
    render(
      <TransactionSelect
        label="Sort by"
        icon={null}
        choices={controls.sort}
        onSelect={onSelect}
      />,
    );

    const select = screen.getByRole("combobox", { name: "Sort by" });
    expect((select as HTMLSelectElement).value).toBe("/transactions");
    fireEvent.change(select, {
      target: { value: "/transactions?sort=amount-asc" },
    });

    expect(onSelect).toHaveBeenCalledWith("/transactions?sort=amount-asc");
  });
});

describe("TransactionSearch", () => {
  it("is a labelled search box that reports what is typed", () => {
    const onChange = vi.fn();
    render(<TransactionSearch value="Sp" onChange={onChange} />);

    const input = screen.getByRole("searchbox", { name: "Search merchants" });
    expect((input as HTMLInputElement).value).toBe("Sp");
    fireEvent.change(input, { target: { value: "Spar" } });

    expect(onChange).toHaveBeenCalledWith("Spar");
  });
});

describe("TransactionControls", () => {
  it("shows the tabs, search, category and sort", () => {
    render(
      <TransactionControls
        controls={controls}
        searchText=""
        onSearchChange={() => {}}
        onSelect={() => {}}
      />,
    );

    expect(
      screen.getByRole("navigation", { name: "Transaction type" }),
    ).toBeTruthy();
    expect(
      screen.getByRole("searchbox", { name: "Search merchants" }),
    ).toBeTruthy();
    expect(screen.getByRole("combobox", { name: "Category" })).toBeTruthy();
    expect(screen.getByRole("combobox", { name: "Sort by" })).toBeTruthy();
  });
});
