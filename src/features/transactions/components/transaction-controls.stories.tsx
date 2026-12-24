import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { TransactionControls } from "./transaction-controls";

const PHONE = { viewport: { value: "360px-740px" } };

const meta = {
  title: "Transactions/TransactionControls",
  component: TransactionControls,
  parameters: { layout: "padded" },
  args: {
    onSelect: () => {},
    onSearchChange: () => {},
    searchText: "",
    controls: {
      category: {
        selectedHref: "/transactions",
        options: [
          { label: "All categories", href: "/transactions" },
          { label: "Groceries", href: "/transactions?category=groceries" },
          { label: "Fees", href: "/transactions?category=fees" },
        ],
      },
      tabs: [
        { label: "All", href: "/transactions", current: true },
        { label: "Money in", href: "/transactions?type=in", current: false },
        { label: "Money out", href: "/transactions?type=out", current: false },
      ],
      sort: {
        selectedHref: "/transactions",
        options: [
          { label: "Newest first", href: "/transactions" },
          { label: "Oldest first", href: "/transactions?sort=date-asc" },
          {
            label: "Highest amount",
            href: "/transactions?sort=amount-desc",
          },
          { label: "Lowest amount", href: "/transactions?sort=amount-asc" },
        ],
      },
    },
  },
} satisfies Meta<typeof TransactionControls>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Searching: Story = { args: { searchText: "Woolworths" } };

export const Dark: Story = { globals: { theme: "dark" } };

export const Phone: Story = { globals: PHONE };

export const PhoneDark: Story = {
  name: "Phone, dark",
  globals: { ...PHONE, theme: "dark" },
};
