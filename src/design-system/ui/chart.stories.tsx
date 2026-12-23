import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Bar, BarChart, CartesianGrid, Tooltip, XAxis, YAxis } from "recharts";
import { ChartContainer } from "./chart";

const DATA = [
  { label: "Mon", spent: 420 },
  { label: "Tue", spent: 180 },
  { label: "Wed", spent: 760 },
  { label: "Thu", spent: 90 },
  { label: "Fri", spent: 1240 },
  { label: "Sat", spent: 640 },
  { label: "Sun", spent: 0 },
];

function SampleChart() {
  return (
    <ChartContainer className="h-56 w-full max-w-xl">
      <BarChart data={DATA} accessibilityLayer={false}>
        <CartesianGrid vertical={false} />
        <XAxis dataKey="label" tickLine={false} axisLine={false} />
        <YAxis width="auto" tickLine={false} axisLine={false} />
        <Tooltip />
        <Bar
          dataKey="spent"
          fill="var(--bar)"
          activeBar={{ fill: "var(--primary)" }}
          radius={[3, 3, 0, 0]}
        />
      </BarChart>
    </ChartContainer>
  );
}

const meta = {
  title: "Design system/Chart",
  component: SampleChart,
  parameters: { layout: "padded" },
} satisfies Meta<typeof SampleChart>;

export default meta;
type Story = StoryObj<typeof meta>;

export const BarChartSample: Story = { name: "Bar chart" };

export const Dark: Story = { globals: { theme: "dark" } };
