import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { buildSpendingFigures } from "../utils/spending-figures";
import { SpendingFigures } from "./spending-figures";

const PHONE = { viewport: { value: "360px-740px" } };

const meta = {
  title: "Overview/SpendingFigures",
  component: SpendingFigures,
  parameters: { layout: "padded" },
  args: {
    state: {
      status: "ready",
      refreshing: false,
      figures: buildSpendingFigures({
        paymentCount: 74,
        totalIncome: { amountCents: 6500000 },
        totalSpent: { amountCents: 3815987 },
        averageDailySpend: { amountCents: 224470 },
      }),
    },
  },
} satisfies Meta<typeof SpendingFigures>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Ready: Story = {};

export const Empty: Story = {
  name: "Empty (no money in or out)",
  args: { state: { status: "empty" } },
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

export const PhoneDark: Story = { globals: { ...PHONE, theme: "dark" } };
