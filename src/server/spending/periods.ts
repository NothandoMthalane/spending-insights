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

export type PeriodInput = {
  month?: string | null;
  range?: RangePreset | null;
  custom?: DateRange | null;
};

export type ResolvedPeriod = {
  month: string | null;
  range: DateRange;
  comparisonRange: DateRange | null;
};

const PRESET_MONTHS: Record<RangePreset, number> = {
  LAST_3_MONTHS: 3,
  LAST_12_MONTHS: 12,
};

function precedingRange(range: DateRange): DateRange {
  const days = countDays(range.from, range.to);
  return { from: addDays(range.from, -days), to: addDays(range.from, -1) };
}

function fullMonths(count: number, skip: number, today: string): DateRange {
  const thisMonth = today.slice(0, 7);
  return {
    from: `${addMonths(thisMonth, -(skip + count - 1))}-01`,
    to: lastDayOfMonth(addMonths(thisMonth, -skip)),
  };
}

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
): ResolvedPeriod {
  const { month, range, custom } = input;
  const set = [month, range, custom].filter((value) => value != null);
  if (set.length !== 1) throw buildError("INVALID_PERIOD");

  if (month != null) {
    if (!isYearMonth(month)) throw buildError("INVALID_PERIOD");
    return resolveMonth(month, available, today);
  }

  if (range != null) {
    const count = PRESET_MONTHS[range];
    if (!count) throw buildError("INVALID_PERIOD");
    return {
      month: null,
      range: trim(fullMonths(count, 1, today), available, today),
      comparisonRange: fullMonths(count, count + 1, today),
    };
  }

  if (
    !custom ||
    !isCalendarDate(custom.from) ||
    !isCalendarDate(custom.to) ||
    custom.from > custom.to
  ) {
    throw buildError("INVALID_PERIOD");
  }
  const trimmed = trim(custom, available, today);
  return {
    month: null,
    range: trimmed,
    comparisonRange: precedingRange(trimmed),
  };
}

export function resolvePeriod(
  input: PeriodInput | null | undefined,
  available: DateRange,
  today: string,
): ResolvedPeriod {
  const isEmpty =
    !input ||
    (input.month == null && input.range == null && input.custom == null);
  const resolved = isEmpty
    ? resolveMonth(defaultPeriodStart(today).slice(0, 7), available, today)
    : resolveRequested(input, available, today);

  const { comparisonRange } = resolved;
  const hasEarlierData =
    comparisonRange !== null && comparisonRange.from >= available.from;

  return {
    ...resolved,
    comparisonRange: hasEarlierData ? comparisonRange : null,
  };
}
