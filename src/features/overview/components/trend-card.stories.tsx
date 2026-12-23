import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { useState } from "react";
import type { Granularity } from "@/__generated__/graphql";
import { addDays, addMonths, lastDayOfMonth } from "@/utils/dates";
import type { Trend, TrendState, TrendView } from "../types";
import { buildTrendState } from "../utils/trend";
import { TrendCard } from "./trend-card";

const PHONE = { viewport: { value: "360px-740px" } };

const DAILY_CENTS = [
  2668745, 90995, 212580, 29825, 60895, 81350, 25860, 84940, 145665, 19910,
  75709, 116355, 65945, 228218, 86340, 2700, 119885,
];

const DAYS: Trend["points"] = DAILY_CENTS.map((amountCents, index) => {
  const date = addDays("2026-12-01", index);
  return { from: date, to: date, spent: { amountCents } };
});

// Last 3 months: 1 Sep to 30 Nov 2026, Monday weeks cut to the edges.
const WEEKS: Trend["points"] = Array.from({ length: 14 }, (_, index) => {
  const from = index === 0 ? "2026-09-01" : addDays("2026-08-31", index * 7);
  const to = index === 13 ? "2026-11-30" : addDays("2026-08-31", index * 7 + 6);
  return {
    from,
    to,
    spent: { amountCents: 850000 + ((index * 37) % 9) * 60000 },
  };
});

const MONTH_CENTS = [
  4707000, 4584000, 4851000, 4938000, 4765000, 4712000, 5026000, 4898000,
  4819000, 4884000, 5011000, 4925000,
];
// Last 12 months: December 2025 to November 2026.
const MONTHS: Trend["points"] = MONTH_CENTS.map((amountCents, index) => {
  const month = addMonths("2025-12", index);
  return {
    from: `${month}-01`,
    to: lastDayOfMonth(month),
    spent: { amountCents },
  };
});

function ready(granularity: Granularity, points: Trend["points"]): TrendState {
  return buildTrendState({
    trend: { granularity, points },
    refreshing: false,
    retry: () => {},
  });
}

// The card is presentational; the toggle's state lives in the module, so the
// story holds it here.
function Interactive({
  state,
  initialView = "chart",
}: {
  state: TrendState;
  initialView?: TrendView;
}) {
  const [view, setView] = useState<TrendView>(initialView);
  return (
    <TrendCard
      state={state}
      view={view}
      onToggleView={() => setView(view === "chart" ? "table" : "chart")}
    />
  );
}

const meta = {
  title: "Overview/TrendCard",
  component: Interactive,
  parameters: { layout: "padded" },
  args: { state: ready("DAY", DAYS) },
} satisfies Meta<typeof Interactive>;

export default meta;
type Story = StoryObj<typeof meta>;

export const ByDay: Story = {};

export const ByWeek: Story = { args: { state: ready("WEEK", WEEKS) } };

export const ByMonth: Story = { args: { state: ready("MONTH", MONTHS) } };

export const TableView: Story = {
  name: "Table view",
  args: { initialView: "table" },
};

export const Empty: Story = {
  name: "Empty (no payments)",
  args: { state: { status: "empty", title: "Spending by day" } },
};

export const Loading: Story = { args: { state: { status: "loading" } } };

export const LoadFailed: Story = {
  args: { state: { status: "error", onRetry: () => {} } },
};

export const PeriodOutsideData: Story = {
  name: "Period outside the data",
  args: { state: { status: "bad-period" } },
};

export const Dark: Story = { globals: { theme: "dark" } };

export const Phone: Story = { globals: PHONE };

export const PhoneDarkByMonth: Story = {
  name: "Phone, dark, by month",
  globals: { ...PHONE, theme: "dark" },
  args: { state: ready("MONTH", MONTHS) },
};
