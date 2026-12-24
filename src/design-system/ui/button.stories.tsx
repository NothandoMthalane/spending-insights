import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Settings } from "lucide-react";
import { Button, buttonVariants } from "./button";

const meta = {
  title: "Design system/Button",
  component: Button,
  args: { children: "Button" },
} satisfies Meta<typeof Button>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Outline: Story = { args: { variant: "outline" } };

export const Primary: Story = { args: { variant: "primary" } };

export const Link: Story = { args: { variant: "link" } };

export const Icon: Story = {
  args: {
    size: "icon",
    "aria-label": "Settings",
    children: <Settings aria-hidden="true" className="size-5" />,
  },
};

export const Together: Story = {
  render: () => (
    <div className="flex flex-wrap items-center gap-3">
      <Button variant="primary">Continue as guest</Button>
      <Button variant="outline">Last 3 months</Button>
      <Button variant="link">View as table</Button>
    </div>
  ),
};

export const Disabled: Story = { args: { variant: "primary", disabled: true } };

export const LinkStyledAnchor: Story = {
  render: () => (
    <a href="#overview" className={buttonVariants({ variant: "link" })}>
      Go to overview
    </a>
  ),
};
