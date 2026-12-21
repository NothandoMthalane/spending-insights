import { addMonths, formatShortMonth } from "@/utils/dates";

const MONTHS_SHOWN = 12;

export type MonthOption = {
  month: string;
  label: string;
  year: string;
  disabled: boolean;
};

// The bar ends at the last month with data, so it never shows a future month.
// Months before the data starts stay in the bar, disabled, so its length and
// position don't shift between customers.
export function buildMonthOptions(availableRange: {
  from: string;
  to: string;
}): MonthOption[] {
  const first = availableRange.from.slice(0, 7);
  const last = availableRange.to.slice(0, 7);
  return Array.from({ length: MONTHS_SHOWN }, (_, index) => {
    const month = addMonths(last, index - (MONTHS_SHOWN - 1));
    return {
      month,
      label: formatShortMonth(month),
      year: month.slice(0, 4),
      disabled: month < first,
    };
  });
}
