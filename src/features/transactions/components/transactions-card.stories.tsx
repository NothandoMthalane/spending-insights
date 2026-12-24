import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import type { TransactionRow } from "../types";

import { TransactionsCard } from "./transactions-card";

const PHONE = { viewport: { value: "360px-740px" } };

const row = (overrides: Partial<TransactionRow>): TransactionRow => ({
  id: "t1",
  href: "/transactions/t1",
  merchant: "Checkers",
  categoryId: "groceries",
  categoryName: "Groceries",
  date: "2 Dec 2026",
  amount: "R450.50",
  kind: "money-out",
  pending: false,
  ...overrides,
});

const meta = {
  title: "Transactions/TransactionsCard",
  component: TransactionsCard,
  parameters: { layout: "padded" },
  args: {
    state: {
      status: "ready",
      count: "60 transactions",
      totals: [
        { label: "Money in", value: "R65 000", moneyIn: true },
        { label: "Money out", value: "R12 345", moneyIn: false },
      ],
      groups: [
        {
          id: "2026-12",
          heading: "December 2026",
          rows: [
            row({ pending: true }),
            row({
              id: "t2",
              merchant: "Woolworths",
              kind: "declined",
              amount: "R999.00",
              categoryId: "household",
              categoryName: "Household",
            }),
          ],
        },
        {
          id: "2026-11",
          heading: "November 2026",
          rows: [
            row({
              id: "t3",
              merchant: "Acme Payroll",
              kind: "money-in",
              amount: "+R65 000.00",
              categoryId: "income",
              categoryName: "Income",
              date: "28 Nov 2026",
            }),
            row({
              id: "t4",
              merchant: "Uber",
              categoryId: "transport",
              categoryName: "Transport",
              amount: "R82.00",
              date: "27 Nov 2026",
            }),
          ],
        },
      ],
      paging: {
        previousHref: null,
        nextHref: "/transactions?after=c-t4",
      },
      refreshing: false,
    },
  },
} satisfies Meta<typeof TransactionsCard>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Ready: Story = {};

export const MiddlePage: Story = {
  name: "Middle page",
  args: {
    state: {
      ...meta.args.state,
      paging: {
        previousHref: "/transactions?before=c-t1",
        nextHref: "/transactions?after=c-t4",
      },
    },
  },
};

export const Empty: Story = {
  name: "Empty (no transactions)",
  args: { state: { status: "empty", clearHref: null } },
};

export const NoMatches: Story = {
  name: "Empty (filters match nothing)",
  args: { state: { status: "empty", clearHref: "/transactions" } },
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

export const PhoneDark: Story = {
  name: "Phone, dark",
  globals: { ...PHONE, theme: "dark" },
};
