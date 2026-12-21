import "server-only";
import type { DateRange } from "@/server/transaction-source/types";
import {
  addDays,
  addMonths,
  countDays,
  defaultPeriodStart,
  earlier,
  isCalendarDate,
  isYearMonth,
  lastDayOfMonth,
  later,
} from "@/utils/dates";
import { buildError } from "@/utils/errors";

export type RangePreset = "LAST_3_MONTHS" | "LAST_12_MONTHS";

// Mirrors the GraphQL PeriodInput, where exactly one field is set.
export type PeriodInput = {
  month?: string | null;
  range?: RangePreset | null;
  custom?: DateRange | null;
};

export type ResolvedPeriod = {
  // Set only when the period is a single month.
  month: string | null;
  range: DateRange;
  // Null when there is no earlier data to compare with.
  comparisonRange: DateRange | null;
};

const PRESET_MONTHS: Record<RangePreset, number> = {
  LAST_3_MONTHS: 3,
  LAST_12_MONTHS: 12,
};

// The same number of days straight before the range.
function precedingRange(range: DateRange): DateRange {
  const days = countDays(range.from, range.to);
  return { from: addDays(range.from, -days), to: addDays(range.from, -1) };
}

// The `count` full months that end `skip` months before this one.
function fullMonths(count: number, skip: number, today: string): DateRange {
  const thisMonth = today.slice(0, 7);
  return {
    from: `${addMonths(thisMonth, -(skip + count - 1))}-01`,
    to: lastDayOfMonth(addMonths(thisMonth, -skip)),
  };
}

// Keeps the range within the data and never past today.
function trim(
  range: DateRange,
  available: DateRange,
  today: string,
): DateRange {
  const from = later(range.from, available.from);
  const to = earlier(range.to, earlier(available.to, today));
  if (from > to) throw buildError("PERIOD_OUT_OF_RANGE");
  return { from, to };
}

function resolveMonth(
  month: string,
  available: DateRange,
  today: string,
): ResolvedPeriod {
  const isCurrent = month === today.slice(0, 7);
  const monthEnd = isCurrent ? today : lastDayOfMonth(month);
  const range = trim({ from: `${month}-01`, to: monthEnd }, available, today);

  // A month cut short, whether by today or by the end of the data, is compared
  // with the same days last month, or all of it if last month is shorter.
  const before = addMonths(month, -1);
  const lastDayBefore = lastDayOfMonth(before);
  const isPartial = isCurrent || range.to < monthEnd;

  return {
    month,
    range,
    comparisonRange: {
      from: `${before}-01`,
      to: isPartial
        ? earlier(`${before}-${range.to.slice(8)}`, lastDayBefore)
        : lastDayBefore,
    },
  };
}

function resolveRequested(
  input: PeriodInput,
  available: DateRange,
  today: string,
): ResolvedPeriod | null {
  const { month, range, custom } = input;
  const set = [month, range, custom].filter((value) => value != null);
  if (set.length !== 1) return null;

  if (month != null) {
    return isYearMonth(month) ? resolveMonth(month, available, today) : null;
  }

  if (range != null) {
    const count = PRESET_MONTHS[range];
    if (!count) return null;
    return {
      month: null,
      range: trim(fullMonths(count, 1, today), available, today),
      comparisonRange: fullMonths(count, count + 1, today),
    };
  }

  if (!custom || !isCalendarDate(custom.from) || !isCalendarDate(custom.to)) {
    return null;
  }
  if (custom.from > custom.to) return null;
  // Compared on the days shown, so a trimmed range is compared like for like.
  const trimmed = trim(custom, available, today);
  return {
    month: null,
    range: trimmed,
    comparisonRange: precedingRange(trimmed),
  };
}

// today and the dates are Johannesburg calendar dates (YYYY-MM-DD).
// Malformed input falls back to the default period. A range partly outside the
// data is trimmed; one entirely outside it throws PERIOD_OUT_OF_RANGE.
export function resolvePeriod(
  input: PeriodInput | null | undefined,
  available: DateRange,
  today: string,
): ResolvedPeriod {
  const resolved =
    (input && resolveRequested(input, available, today)) ||
    resolveMonth(defaultPeriodStart(today).slice(0, 7), available, today);

  const { comparisonRange } = resolved;
  const hasEarlierData =
    comparisonRange !== null && comparisonRange.from >= available.from;

  return {
    ...resolved,
    comparisonRange: hasEarlierData ? comparisonRange : null,
  };
}
