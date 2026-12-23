import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import type { CategoryChange } from "../types";
import { buildSpendingChangesState } from "../utils/spending-changes";
import { SpendingChanges } from "./spending-changes";

const PHONE = { viewport: { value: "360px-740px" } };

const change = (
  id: string,
  name: string,
  previousCents: number,
  spentCents: number,
): CategoryChange => ({
  category: { id, name },
  spent: { amountCents: spentCents },
  previousSpent: { amountCents: previousCents },
  change: { amountCents: spentCents - previousCents },
  changePercent:
    previousCents === 0
      ? null
      : ((spentCents - previousCents) / previousCents) * 100,
});

const RISES = [
  change("groceries", "Groceries", 375000, 462000),
  change("household", "Household", 640000, 762400),
  change("subscriptions", "Subscriptions", 0, 7199),
];

const FALLS = [
  change("eating-out", "Eating out", 231000, 176150),
  change("transport", "Transport", 230000, 191225),
  change("personal", "Personal", 81000, 69000),
];

const buildReady = (rises: CategoryChange[], falls: CategoryChange[]) =>
  buildSpendingChangesState({
    changes: {
      period: { comparisonRange: { from: "2026-11-01", to: "2026-11-17" } },
      spendingInsights: { biggestRises: rises, biggestFalls: falls },
    },
    period: null,
    refreshing: false,
    retry: () => {},
  });

const meta = {
  title: "Insights/SpendingChanges",
  component: SpendingChanges,
  parameters: { layout: "padded" },
  args: { state: buildReady(RISES, FALLS) },
} satisfies Meta<typeof SpendingChanges>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Ready: Story = {};

export const NoFalls: Story = {
  name: "Nothing went down",
  args: { state: buildReady(RISES, []) },
};

export const NothingToCompare: Story = {
  name: "Nothing to compare with",
  args: { state: { status: "nothing-to-compare" } },
};

export const Loading: Story = { args: { state: { status: "loading" } } };

export const CompareFailed: Story = {
  name: "Comparison failed",
  args: { state: { status: "error", onRetry: () => {} } },
};

export const PeriodOutsideData: Story = {
  name: "Period outside the data",
  args: { state: { status: "bad-period" } },
};

export const Dark: Story = { globals: { theme: "dark" } };

export const Phone: Story = { globals: PHONE };

export const PhoneDark: Story = {
  name: "Phone, dark",
  globals: { ...PHONE, theme: "dark" },
};
