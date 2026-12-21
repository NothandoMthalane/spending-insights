import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { ThemeProvider } from "./theme-provider";
import { ThemeToggle } from "./theme-toggle";

// The toolbar theme switch and this toggle both set data-theme on <html>,
// so whichever was used last wins.
const meta = {
  title: "Components/ThemeToggle",
  component: ThemeToggle,
  decorators: [
    (Story) => (
      <ThemeProvider>
        <Story />
      </ThemeProvider>
    ),
  ],
} satisfies Meta<typeof ThemeToggle>;

export default meta;
type Story = StoryObj<typeof meta>;

export const IconOnly: Story = {};

export const WithLabel: Story = { args: { showLabel: true } };
