import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { CategoryAvatar } from "./category-avatar";

const CATEGORY_IDS = [
  "groceries",
  "household",
  "transport",
  "eating-out",
  "transfers",
  "personal",
  "medical",
  "fees",
  "loans",
  "subscriptions",
  "income",
];

const meta = {
  title: "Components/CategoryAvatar",
  component: CategoryAvatar,
  args: { categoryId: "groceries" },
} satisfies Meta<typeof CategoryAvatar>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Groceries: Story = {};

export const AllCategories: Story = {
  name: "All categories",
  render: () => (
    <ul className="flex flex-col gap-2">
      {CATEGORY_IDS.map((id) => (
        <li key={id} className="flex items-center gap-3">
          <CategoryAvatar categoryId={id} />
          {id}
        </li>
      ))}
    </ul>
  ),
};

export const Dark: Story = { globals: { theme: "dark" } };
