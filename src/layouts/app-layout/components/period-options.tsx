"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { RangePreset } from "@/__generated__/graphql";
import { cn } from "@/utils/cn";
import type { PeriodSelection } from "@/utils/period-params";
import type { MonthOption } from "../utils/month-options";

export const RANGE_LABELS: Record<RangePreset, string> = {
  LAST_3_MONTHS: "Last 3 months",
  LAST_12_MONTHS: "Last 12 months",
};

const RANGES: RangePreset[] = ["LAST_3_MONTHS", "LAST_12_MONTHS"];

const OPTION_CLASS =
  "relative min-h-11 rounded-lg text-small text-muted before:absolute before:inset-x-3 before:bottom-1 before:h-0.5 before:rounded-full hover:bg-tint disabled:pointer-events-none disabled:opacity-40";
const SELECTED_CLASS = "bg-tint font-semibold text-primary before:bg-primary";
const ARROW_CLASS =
  "flex size-11 flex-none items-center justify-center rounded-lg text-muted hover:bg-tint disabled:pointer-events-none disabled:opacity-40 desktop:hidden";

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
  const [edges, setEdges] = useState({ atStart: false, atEnd: true });
  const selectedMonth =
    selected && "month" in selected ? selected.month : undefined;

  useEffect(() => {
    const strip = scroller.current;
    if (!strip) return;
    const chosen = strip.querySelector<HTMLElement>('[aria-pressed="true"]');
    strip.scrollLeft = chosen
      ? chosen.offsetLeft + chosen.offsetWidth - strip.clientWidth
      : strip.scrollWidth;
  }, []);

  const updateEdges = () => {
    const strip = scroller.current;
    if (!strip) return;
    setEdges({
      atStart: strip.scrollLeft <= 0,
      atEnd: strip.scrollLeft + strip.clientWidth >= strip.scrollWidth - 1,
    });
  };

  const scrollMonths = (direction: number) =>
    scroller.current?.scrollBy({
      left: direction * scroller.current.clientWidth,
    });

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center">
        <button
          type="button"
          aria-label="Earlier months"
          disabled={edges.atStart}
          onClick={() => scrollMonths(-1)}
          className={ARROW_CLASS}
        >
          <ChevronLeft aria-hidden="true" className="size-5" />
        </button>
        <div
          ref={scroller}
          role="group"
          aria-label="Choose a month"
          onScroll={updateEdges}
          className="relative flex min-w-0 flex-1 snap-x scroll-smooth gap-1 overflow-x-auto p-1 motion-reduce:scroll-auto"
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
                <span>{label}</span> <span className="text-label">{year}</span>
              </button>
            );
          })}
        </div>
        <button
          type="button"
          aria-label="Later months"
          disabled={edges.atEnd}
          onClick={() => scrollMonths(1)}
          className={ARROW_CLASS}
        >
          <ChevronRight aria-hidden="true" className="size-5" />
        </button>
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
                "border border-field px-4",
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
