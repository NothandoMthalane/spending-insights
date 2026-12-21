import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Card } from "./card";
import { Skeleton } from "./skeleton";

const meta = {
  title: "Design system/Skeleton",
  component: Skeleton,
} satisfies Meta<typeof Skeleton>;

export default meta;
type Story = StoryObj<typeof meta>;

export const CardPlaceholder: Story = {
  render: () => (
    <Card className="flex flex-col gap-3">
      <Skeleton className="h-4 w-1/3" />
      <Skeleton className="h-8 w-2/3" />
      <Skeleton className="h-4 w-1/2" />
    </Card>
  ),
};
