import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Search } from "lucide-react";
import { Field, Select, TextInput } from "./field";

const meta = {
  title: "Design system/Field",
  component: Field,
  args: { label: "Search", children: <TextInput placeholder="Search" /> },
} satisfies Meta<typeof Field>;

export default meta;
type Story = StoryObj<typeof meta>;

export const TextWithIcon: Story = { args: { icon: <Search /> } };

export const SelectField: Story = {
  args: {
    label: "Category",
    children: (
      <Select>
        <option>All categories</option>
        <option>Groceries</option>
      </Select>
    ),
  },
};
