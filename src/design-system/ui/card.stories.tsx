import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Card } from "./card";

const meta = {
  title: "Design system/Card",
  component: Card,
} satisfies Meta<typeof Card>;

export default meta;
type Story = StoryObj<typeof meta>;

export const WithContent: Story = {
  render: () => (
    <Card>
      <h2>Spent this month</h2>
      <p className="text-amount">R 12 480,50</p>
      <p className="text-small text-muted">Up 4% on last month</p>
    </Card>
  ),
};
