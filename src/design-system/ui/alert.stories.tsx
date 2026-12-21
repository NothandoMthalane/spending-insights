import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { fn } from "storybook/test";
import { Alert } from "./alert";

const meta = {
  title: "Design system/Alert",
  component: Alert,
} satisfies Meta<typeof Alert>;

export default meta;
type Story = StoryObj<typeof meta>;

export const ErrorWithRetry: Story = {
  args: {
    title: "We couldn't load your spending",
    children: "Something went wrong on our side.",
    onRetry: fn(),
  },
};

export const ErrorWithoutRetry: Story = {
  args: {
    title: "We couldn't load your spending",
    children: "Something went wrong on our side.",
  },
};

export const Empty: Story = {
  args: {
    tone: "empty",
    title: "No transactions yet",
    children: "Try a different date range.",
  },
};
