import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { HeaderCurves } from "./header-curves";

const meta = {
  title: "Components/HeaderCurves",
  component: HeaderCurves,
  parameters: { layout: "fullscreen" },
} satisfies Meta<typeof HeaderCurves>;

export default meta;
type Story = StoryObj<typeof meta>;

export const BehindAPageTitle: Story = {
  render: () => (
    <div className="relative isolate bg-page p-8">
      <HeaderCurves />
      <h1>Overview</h1>
    </div>
  ),
};
