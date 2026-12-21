import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { ThemeProvider } from "@/components/theme-provider";
import { AppLayout } from "./app-layout";

const PHONE = { viewport: { value: "360px-740px" } };

const atPath = (pathname: string) => ({
  nextjs: { appDirectory: true, navigation: { pathname } },
});

const meta = {
  title: "Layouts/AppLayout",
  component: AppLayout,
  args: { children: <h1>Page title</h1> },
  parameters: { layout: "fullscreen", ...atPath("/overview") },
  decorators: [
    (Story) => (
      <ThemeProvider>
        <Story />
      </ThemeProvider>
    ),
  ],
} satisfies Meta<typeof AppLayout>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Overview: Story = {};

export const Insights: Story = { parameters: atPath("/insights") };

export const Transactions: Story = { parameters: atPath("/transactions") };

export const InsideASection: Story = {
  name: "Transaction page (marks Transactions)",
  parameters: atPath("/transactions/tx-123"),
};

export const NothingCurrent: Story = {
  name: "Unknown page (nothing marked)",
  parameters: atPath("/no-such-page"),
};

export const Dark: Story = { globals: { theme: "dark" } };

export const Phone: Story = { globals: PHONE };

export const PhoneDark: Story = { globals: { ...PHONE, theme: "dark" } };
