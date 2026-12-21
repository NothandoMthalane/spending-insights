"use client";

import { useEffect, useRef } from "react";
import type { RangePreset } from "@/__generated__/graphql";
import { cn } from "@/utils/cn";
import type { PeriodSelection } from "@/utils/period-params";
import type { MonthOption } from "../utils/month-options";

export const RANGE_LABELS: Record<RangePreset, string> = {
  LAST_3_MONTHS: "Last 3 months",
  LAST_12_MONTHS: "Last 12 months",
};

const RANGES = Object.keys(RANGE_LABELS) as RangePreset[];

// The bar under the chosen option is the cue that isn't colour; the weight is
// another, and aria-pressed carries it to screen readers.
const OPTION_CLASS =
  "relative min-h-11 rounded-lg text-small text-muted before:absolute before:inset-x-3 before:bottom-1 before:h-0.5 before:rounded-full hover:bg-tint disabled:pointer-events-none disabled:opacity-40";
const SELECTED_CLASS = "bg-tint font-semibold text-primary before:bg-primary";

type PeriodOptionsProps = {
  months: MonthOption[];
  selected: PeriodSelection | null;
  onSelect: (selection: PeriodSelection) => void;
};

export function PeriodOptions({
  months,
  selected,
  onSelect,
}: PeriodOptionsProps) {
  const scroller = useRef<HTMLDivElement>(null);
  const selectedMonth =
    selected && "month" in selected ? selected.month : undefined;

  // Phones show four months at a time. Open on the chosen month (the newest by
  // default), so earlier months are a swipe to the left. An instant jump, not
  // a smooth scroll, so nothing moves for people who prefer reduced motion.
  useEffect(() => {
    const strip = scroller.current;
    if (!strip) return;
    const chosen = strip.querySelector<HTMLElement>('[aria-pressed="true"]');
    strip.scrollLeft = chosen
      ? chosen.offsetLeft + chosen.offsetWidth - strip.clientWidth
      : strip.scrollWidth;
    // Only on mount: after that the person is in charge of the scroll.
  }, []);

  return (
    <div className="flex flex-col gap-2">
      <div
        ref={scroller}
        role="group"
        aria-label="Choose a month"
        className="relative flex snap-x gap-1 overflow-x-auto p-1"
      >
        {months.map(({ month, label, year, disabled }) => {
          const isSelected = month === selectedMonth;
          return (
            <button
              key={month}
              type="button"
              aria-pressed={isSelected}
              disabled={disabled}
              onClick={() => onSelect({ month })}
              className={cn(
                OPTION_CLASS,
                "flex flex-none basis-[calc(25%-0.1875rem)] snap-start flex-col items-center justify-center py-1 desktop:flex-1 desktop:basis-0",
                isSelected && SELECTED_CLASS,
              )}
            >
              {/* The space makes the name "Dec 2026", the same as the visible text. */}
              <span>{label}</span> <span className="text-label">{year}</span>
            </button>
          );
        })}
      </div>
      <div
        role="group"
        aria-label="Choose a longer period"
        className="grid grid-cols-2 gap-1 px-1 desktop:flex"
      >
        {RANGES.map((range) => {
          const isSelected =
            selected !== null &&
            "range" in selected &&
            selected.range === range;
          return (
            <button
              key={range}
              type="button"
              aria-pressed={isSelected}
              onClick={() => onSelect({ range })}
              className={cn(
                OPTION_CLASS,
                "border border-line px-4",
                isSelected && SELECTED_CLASS,
              )}
            >
              {RANGE_LABELS[range]}
            </button>
          );
        })}
      </div>
    </div>
  );
}
