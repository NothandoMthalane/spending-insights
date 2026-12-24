import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import type { TransactionDetails } from "../types";
import { TransactionDetailsCard } from "./transaction-details-card";

const PHONE = { viewport: { value: "360px-740px" } };

const details: TransactionDetails = {
  merchant: "Checkers",
  categoryId: "groceries",
  categoryName: "Groceries",
  amount: "R450.50",
  kind: "money-out",
  pending: false,
  fields: [
    { label: "Type", value: "Card purchase" },
    { label: "Account", value: "Everyday Account" },
    { label: "Date", value: "1 Dec 2026" },
    { label: "Posting date", value: "3 Dec 2026" },
    { label: "Description", value: "Checkers card purchase" },
    { label: "Details", value: "Checkers Sandton ZA" },
    { label: "Category", value: "Groceries" },
  ],
  postingNote: null,
};

const meta = {
  title: "Transactions/TransactionDetailsCard",
  component: TransactionDetailsCard,
  parameters: { layout: "padded" },
  args: { state: { status: "ready", details } },
} satisfies Meta<typeof TransactionDetailsCard>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Completed: Story = {};

export const Phone: Story = { globals: PHONE };

export const Dark: Story = { globals: { theme: "dark" } };

export const MoneyIn: Story = {
  args: {
    state: {
      status: "ready",
      details: { ...details, amount: "+R65 000.00", kind: "money-in" },
    },
  },
};

export const Pending: Story = {
  args: {
    state: {
      status: "ready",
      details: {
        ...details,
        pending: true,
        fields: details.fields.map((field) =>
          field.label === "Posting date"
            ? { ...field, value: "Pending" }
            : field,
        ),
        postingNote:
          "This payment already counts against your available balance.",
      },
    },
  },
};

export const Declined: Story = {
  args: {
    state: {
      status: "ready",
      details: { ...details, kind: "declined" },
    },
  },
};

export const Loading: Story = { args: { state: { status: "loading" } } };

export const Error: Story = {
  args: { state: { status: "error", onRetry: () => {} } },
};
