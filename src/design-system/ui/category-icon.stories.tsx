import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { ShoppingCart } from "lucide-react";
import { CategoryIcon } from "./category-icon";

const meta = {
  title: "Design system/CategoryIcon",
  component: CategoryIcon,
  args: { icon: ShoppingCart },
} satisfies Meta<typeof CategoryIcon>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Large: Story = { args: { size: "large" } };
