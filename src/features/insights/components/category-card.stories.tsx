import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { useState } from "react";
import type { CategorySpending, CategoryState, CategoryView } from "../types";
import { buildCategoryState } from "../utils/categories";
import { CategoryCard } from "./category-card";

const PHONE = { viewport: { value: "360px-740px" } };

const category = (
  id: string,
  name: string,
  amountCents: number,
  paymentCount: number,
): CategorySpending => ({
  category: { id, name },
  spent: { amountCents },
  sharePercent: (amountCents / 4115900) * 100,
  paymentCount,
});

const CATEGORIES = [
  category("loans", "Loans", 2177000, 2),
  category("household", "Household", 762400, 7),
  category("groceries", "Groceries", 462140, 17),
  category("transport", "Transport", 191225, 11),
  category("eating-out", "Eating out", 176105, 13),
  category("transfers", "Transfers", 120000, 3),
  category("personal", "Personal", 69000, 5),
  category("subscriptions", "Subscriptions", 63517, 3),
  category("medical", "Medical", 42000, 2),
  category("fees", "Fees", 2513, 8),
];

const READY = buildCategoryState({
  categories: CATEGORIES,
  period: null,
  refreshing: false,
  retry: () => {},
});

function Interactive({
  state,
  initialView = "list",
}: {
  state: CategoryState;
  initialView?: CategoryView;
}) {
  const [view, setView] = useState<CategoryView>(initialView);
  return (
    <CategoryCard
      state={state}
      view={view}
      onToggleView={() => setView(view === "list" ? "table" : "list")}
    />
  );
}

const meta = {
  title: "Insights/CategoryCard",
  component: Interactive,
  parameters: { layout: "padded" },
  args: { state: READY },
} satisfies Meta<typeof Interactive>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Ready: Story = {};

export const TableView: Story = {
  name: "Table view",
  args: { initialView: "table" },
};

export const Empty: Story = {
  name: "Empty (no payments)",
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

export const PhoneDarkTable: Story = {
  name: "Phone, dark, table",
  globals: { ...PHONE, theme: "dark" },
  args: { initialView: "table" },
};
