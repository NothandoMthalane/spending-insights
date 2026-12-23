import { Bar, BarChart, CartesianGrid, Tooltip, XAxis, YAxis } from "recharts";
import { ChartContainer } from "@/design-system/ui/chart";
import { formatMoneyRounded } from "@/utils/money";
import type { TrendRow } from "../types";

// Recharts picks round tick values; rounding guards the money helper, which
// only takes whole cents.
const formatTick = (cents: number) => formatMoneyRounded(Math.round(cents));

// Recharts fills in `active` and `payload` when it shows the tooltip.
function TrendTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: { payload: TrendRow }[];
}) {
  if (!active || !payload?.length) return null;
  const row = payload[0].payload;

  return (
    <div className="grid min-w-32 gap-1 rounded-lg border border-line bg-card px-2.5 py-1.5 text-small text-text">
      <p className="font-medium">{row.label}</p>
      <div className="flex items-center justify-between gap-4">
        <span className="flex items-center gap-1.5 text-muted">
          <span aria-hidden="true" className="size-2.5 rounded-xs bg-bar" />
          Spent
        </span>
        <span className="font-medium">
          {formatMoneyRounded(row.spentCents)}
        </span>
      </div>
    </div>
  );
}

// Loaded on its own (see TrendCard), so Recharts stays out of the page's
// first download. The card around it carries the accessible summary and the
// table view, so the chart itself is hidden from screen readers.
export default function TrendChart({ rows }: { rows: TrendRow[] }) {
  return (
    <ChartContainer className="size-full">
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
        <Tooltip content={<TrendTooltip />} />
        <Bar
          dataKey="spentCents"
          fill="var(--bar)"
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
