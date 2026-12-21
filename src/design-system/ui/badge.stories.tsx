import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Badge } from "./badge";

const meta = {
  title: "Design system/Badge",
  component: Badge,
  args: { children: "Pending" },
} satisfies Meta<typeof Badge>;

export default meta;
export const Default: StoryObj<typeof meta> = {};
