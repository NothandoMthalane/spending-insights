import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { PageNotFound } from "./page-not-found";

const meta = {
  title: "Components/PageNotFound",
  component: PageNotFound,
} satisfies Meta<typeof PageNotFound>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Dark: Story = { globals: { theme: "dark" } };

export const Phone: Story = { globals: { viewport: { value: "360px-740px" } } };
