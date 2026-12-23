import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { MainInsightCard } from "./main-insight-card";

const PHONE = { viewport: { value: "360px-740px" } };

const meta = {
  title: "Overview/MainInsightCard",
  component: MainInsightCard,
  parameters: { layout: "padded" },
  args: {
    state: {
      status: "ready",
      direction: "UP",
      headline:
        "You spent R1 520 more than by this point last month, mostly on groceries",
      detail: "Groceries went up by R870.",
      href: "/insights",
      refreshing: false,
    },
  },
} satisfies Meta<typeof MainInsightCard>;

export default meta;
type Story = StoryObj<typeof meta>;

export const SpentMore: Story = {};

export const SpentLess: Story = {
  args: {
    state: {
      status: "ready",
      direction: "DOWN",
      headline:
        "You spent R2 310 less than in November 2026, led by eating out",
      detail: "Eating out went down by R940.",
      href: "/insights",
      refreshing: false,
    },
  },
};

export const AboutTheSame: Story = {
  args: {
    state: {
      status: "ready",
      direction: "SAME",
      headline: "You spent about the same as by this point last month",
      detail: null,
      href: "/insights",
      refreshing: false,
    },
  },
};

export const NothingToCompare: Story = {
  args: {
    state: {
      status: "ready",
      direction: null,
      headline: "You spent the most on groceries",
      detail: "There's no earlier spending to compare this period with.",
      href: "/insights",
      refreshing: false,
    },
  },
};

export const Empty: Story = {
  name: "Empty (nothing spent)",
  args: { state: { status: "empty" } },
};

export const Loading: Story = { args: { state: { status: "loading" } } };

export const CompareFailed: Story = {
  args: { state: { status: "error", onRetry: () => {} } },
};

export const PeriodOutsideData: Story = {
  args: { state: { status: "bad-period" } },
};

export const Dark: Story = { globals: { theme: "dark" } };

export const Phone: Story = { globals: PHONE };

export const PhoneDark: Story = { globals: { ...PHONE, theme: "dark" } };
