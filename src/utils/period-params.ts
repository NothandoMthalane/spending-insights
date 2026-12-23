import type { RangePreset } from "@/__generated__/graphql";
import { isYearMonth } from "./dates";

export type PeriodSelection = { month: string } | { range: RangePreset };

const RANGE_PARAMS: Record<string, RangePreset> = {
  "last-3-months": "LAST_3_MONTHS",
  "last-12-months": "LAST_12_MONTHS",
};

const RANGE_VALUES: Record<RangePreset, string> = {
  LAST_3_MONTHS: "last-3-months",
  LAST_12_MONTHS: "last-12-months",
};

const PERIOD_PARAMS = ["month", "range", "from", "to"];

type ReadableParams = Pick<URLSearchParams, "get" | "toString">;

export function parsePeriodParams(
  params: ReadableParams,
): PeriodSelection | null {
  const range = params.get("range");
  if (range !== null) {
    return Object.hasOwn(RANGE_PARAMS, range)
      ? { range: RANGE_PARAMS[range] }
      : null;
  }
  const month = params.get("month");
  return isYearMonth(month) ? { month } : null;
}

export function buildPeriodSearch(
  current: ReadableParams,
  selection: PeriodSelection | null,
): string {
  const next = new URLSearchParams(current.toString());
  for (const name of PERIOD_PARAMS) next.delete(name);
  if (selection && "month" in selection) next.set("month", selection.month);
  if (selection && "range" in selection) {
    next.set("range", RANGE_VALUES[selection.range]);
  }
  const search = next.toString();
  return search ? `?${search}` : "";
}
