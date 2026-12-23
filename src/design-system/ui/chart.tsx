"use client";

import type { ReactNode } from "react";
import { ResponsiveContainer } from "recharts";
import { cn } from "@/utils/cn";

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
