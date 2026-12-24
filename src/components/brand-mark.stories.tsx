import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { BrandMark } from "./brand-mark";

const meta = {
  title: "Components/BrandMark",
  component: BrandMark,
} satisfies Meta<typeof BrandMark>;

export default meta;
type Story = StoryObj<typeof meta>;

export const OnPage: Story = {
  render: () => (
    <div className="flex items-center gap-3 text-primary">
      <BrandMark />
      <span className="font-display text-h2">Spending Insights</span>
    </div>
  ),
};

export const OnMenu: Story = {
  render: () => (
    <div className="flex items-center gap-3 bg-nav p-4 text-on-nav">
      <BrandMark />
      <span className="font-display text-h2">Spending Insights</span>
    </div>
  ),
};
