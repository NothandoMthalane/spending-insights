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

export const Info: Story = {
  args: {
    tone: "info",
    title: "6 transactions are pending",
    children: "Pending amounts can still change.",
  },
};

export const CenteredEmpty: Story = {
  args: {
    tone: "empty",
    centered: true,
    title: "No transactions yet",
    children: "Try a different date range.",
  },
};

export const CenteredError: Story = {
  args: {
    centered: true,
    title: "We couldn't load this page",
    children: "Something went wrong on our side.",
    onRetry: fn(),
  },
};
