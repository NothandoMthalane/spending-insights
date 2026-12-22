import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { BalanceHeader } from "./balance-header";

const PHONE = { viewport: { value: "360px-740px" } };

const meta = {
  title: "Overview/BalanceHeader",
  component: BalanceHeader,
  parameters: { layout: "padded" },
  args: {
    state: {
      status: "ready",
      accountName: "Main Account",
      availableCents: 4244083,
      currentCents: 4363968,
    },
  },
} satisfies Meta<typeof BalanceHeader>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Ready: Story = {};

export const Overdrawn: Story = {
  args: {
    state: {
      status: "ready",
      accountName: "Main Account",
      availableCents: -385000,
      currentCents: -385000,
    },
  },
};

export const Loading: Story = { args: { state: { status: "loading" } } };

export const LoadFailed: Story = {
  args: { state: { status: "error", onRetry: () => {} } },
};

export const Dark: Story = { globals: { theme: "dark" } };

export const Phone: Story = { globals: PHONE };
