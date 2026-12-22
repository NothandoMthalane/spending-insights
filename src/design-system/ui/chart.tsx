"use client";

import * as React from "react";
import * as RechartsPrimitive from "recharts";
import type { TooltipContentProps } from "recharts";
import { cn } from "@/utils/cn";

// Adapted from shadcn/ui's chart. Colours come from the semantic tokens, which
// already switch with the theme, so the per-theme <style> block is dropped and
// each series gets a --color-<key> variable on the container instead.
// Recharts writes its grey tick colour as an inline style, so the tick rule
// needs !important to use the muted token.
export type ChartConfig = Record<string, { label: string; color: string }>;

const ChartContext = React.createContext<{ config: ChartConfig } | null>(null);

function useChart() {
  const context = React.useContext(ChartContext);
  if (!context) {
    throw new Error("useChart must be used within a <ChartContainer />");
  }
  return context;
}

export function ChartContainer({
  config,
  className,
  style,
  children,
  ...props
}: React.ComponentProps<"div"> & {
  config: ChartConfig;
  children: React.ComponentProps<
    typeof RechartsPrimitive.ResponsiveContainer
  >["children"];
}) {
  const colours = Object.fromEntries(
    Object.entries(config).map(([key, { color }]) => [`--color-${key}`, color]),
  );

  return (
    <ChartContext.Provider value={{ config }}>
      <div
        data-slot="chart"
        className={cn(
          "flex justify-center text-label text-muted [&_.recharts-cartesian-axis-tick-value]:fill-muted! [&_.recharts-cartesian-grid_line]:stroke-line [&_.recharts-rectangle.recharts-tooltip-cursor]:fill-tint [&_.recharts-rectangle.recharts-tooltip-cursor]:stroke-none [&_.recharts-surface]:outline-hidden",
          className,
        )}
        style={{ ...colours, ...style }}
        {...props}
      >
        <RechartsPrimitive.ResponsiveContainer>
          {children}
        </RechartsPrimitive.ResponsiveContainer>
      </div>
    </ChartContext.Provider>
  );
}

export const ChartTooltip = RechartsPrimitive.Tooltip;

type ChartTooltipContentProps = Partial<
  Pick<TooltipContentProps<number, string>, "active" | "payload">
> & {
  // Reads the row's own label, so the tooltip can say more than the axis.
  labelKey?: string;
  formatValue?: (value: number) => string;
};

export function ChartTooltipContent({
  active,
  payload,
  labelKey,
  formatValue = String,
}: ChartTooltipContentProps) {
  const { config } = useChart();
  if (!active || !payload?.length) return null;

  const row = payload[0].payload as Record<string, unknown> | undefined;
  const label = labelKey && row ? String(row[labelKey]) : null;

  return (
    <div className="grid min-w-32 gap-1 rounded-lg border border-line bg-card px-2.5 py-1.5 text-small text-text">
      {label ? <p className="font-medium">{label}</p> : null}
      {payload.map((item) => {
        const key = String(item.dataKey);
        return (
          <div key={key} className="flex items-center justify-between gap-4">
            <span className="flex items-center gap-1.5 text-muted">
              <span
                aria-hidden="true"
                className="size-2.5 rounded-xs"
                style={{ backgroundColor: `var(--color-${key})` }}
              />
              {config[key]?.label ?? key}
            </span>
            <span className="font-medium">
              {typeof item.value === "number" ? formatValue(item.value) : null}
            </span>
          </div>
        );
      })}
    </div>
  );
}
