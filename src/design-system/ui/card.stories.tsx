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

export const SideBySide: Story = {
  render: () => (
    <div className="grid gap-4 bg-page p-4 desktop:grid-cols-2">
      <Card>
        <h3 className="text-h3">Groceries</h3>
        <p className="text-amount">R 4 210,00</p>
        <p className="text-small text-up">Up R 620,00 on last month</p>
      </Card>
      <Card>
        <h3 className="text-h3">Eating out</h3>
        <p className="text-amount">R 1 180,00</p>
        <p className="text-small text-down">Down R 340,00 on last month</p>
      </Card>
    </div>
  ),
};
