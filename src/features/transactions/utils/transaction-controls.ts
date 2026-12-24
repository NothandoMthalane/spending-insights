import type { TransactionControls } from "../types";
import { buildFilterHref, parseTransactionParams } from "./transaction-params";

type ReadableParams = Pick<URLSearchParams, "get" | "toString">;

const TABS = [
  { label: "All", type: null },
  { label: "Money in", type: "in" },
  { label: "Money out", type: "out" },
];

const SORTS = [
  { label: "Newest first", sort: "date-desc" },
  { label: "Oldest first", sort: "date-asc" },
  { label: "Highest amount", sort: "amount-desc" },
  { label: "Lowest amount", sort: "amount-asc" },
];

export function buildTransactionControls(
  current: ReadableParams,
): TransactionControls {
  const { direction, sort } = parseTransactionParams(current);
  const currentType =
    direction === "CREDIT" ? "in" : direction === "DEBIT" ? "out" : null;

  const options = SORTS.map((option) => ({
    label: option.label,
    sort: option.sort,
    href: buildFilterHref(
      current,
      "sort",
      option.sort === "date-desc" ? null : option.sort,
    ),
  }));

  return {
    tabs: TABS.map((tab) => ({
      label: tab.label,
      href: buildFilterHref(current, "type", tab.type),
      current: tab.type === currentType,
    })),
    sort: {
      selectedHref: options.find((option) => option.sort === sort)?.href ?? "",
      options: options.map(({ label, href }) => ({ label, href })),
    },
  };
}

export function buildClearFiltersHref(current: ReadableParams): string | null {
  const { direction, categoryId } = parseTransactionParams(current);
  if (!direction && !categoryId) return null;
  const next = new URLSearchParams(current.toString());
  for (const name of ["type", "category", "after", "before"]) {
    next.delete(name);
  }
  const search = next.toString();
  return search ? `/transactions?${search}` : "/transactions";
}
