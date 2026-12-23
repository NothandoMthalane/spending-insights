import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/design-system/ui/chart";
import { formatMoneyRounded } from "@/utils/money";
import type { TrendRow } from "../utils/trend";

const CONFIG = {
  spentCents: { label: "Spent", color: "var(--bar)" },
} satisfies ChartConfig;

// Recharts picks round tick values; rounding guards the money helper, which
// only takes whole cents.
const formatTick = (cents: number) => formatMoneyRounded(Math.round(cents));

// Loaded on its own (see TrendCard), so Recharts stays out of the page's
// first download. The card around it carries the accessible summary and the
// table view, so the SVG itself is hidden from screen readers.
export default function TrendChart({ rows }: { rows: TrendRow[] }) {
  return (
    <ChartContainer config={CONFIG} className="size-full" aria-hidden="true">
      <BarChart
        data={rows}
        accessibilityLayer={false}
        margin={{ top: 8, right: 0, bottom: 0, left: 0 }}
      >
        <CartesianGrid vertical={false} />
        <XAxis
          dataKey="axisLabel"
          tickLine={false}
          axisLine={false}
          tickMargin={6}
          minTickGap={4}
        />
        <YAxis
          width="auto"
          tickLine={false}
          axisLine={false}
          allowDecimals={false}
          tickFormatter={formatTick}
        />
        <ChartTooltip
          content={
            <ChartTooltipContent labelKey="label" formatValue={formatTick} />
          }
        />
        <Bar
          dataKey="spentCents"
          fill="var(--color-spentCents)"
          activeBar={{ fill: "var(--primary)" }}
          radius={[3, 3, 0, 0]}
          // "auto" turns the animation off when the person prefers reduced
          // motion, and during the server render.
          isAnimationActive="auto"
        />
      </BarChart>
    </ChartContainer>
  );
}
