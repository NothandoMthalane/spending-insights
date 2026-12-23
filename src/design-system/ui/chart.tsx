"use client";

import type { ReactNode } from "react";
import { ResponsiveContainer } from "recharts";
import { cn } from "@/utils/cn";

// Adapted from shadcn/ui's chart container. Colours come from the semantic
// tokens, which already switch with the theme. Recharts writes its grey tick
// colour as an inline style, so the tick rule needs !important to use the
// muted token.
export function ChartContainer({
  className,
  children,
}: {
  className?: string;
  children: ReactNode;
}) {
  return (
    <div
      data-slot="chart"
      aria-hidden="true"
      className={cn(
        "flex justify-center text-label text-muted [&_.recharts-cartesian-axis-tick-value]:fill-muted! [&_.recharts-cartesian-grid_line]:stroke-line [&_.recharts-rectangle.recharts-tooltip-cursor]:fill-tint [&_.recharts-rectangle.recharts-tooltip-cursor]:stroke-none [&_.recharts-surface]:outline-hidden",
        className,
      )}
    >
      <ResponsiveContainer>{children}</ResponsiveContainer>
    </div>
  );
}
