import { MockedProvider } from "@apollo/client/testing/react";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { GraphQLError } from "graphql";
import {
  PeriodControlDocument,
  type PeriodInput,
} from "@/__generated__/graphql";
import { PeriodControl } from "./period-control";

const PHONE = { viewport: { value: "360px-740px" } };

type DateRange = { from: string; to: string };

const range = (from: string, to: string) => ({
  __typename: "DateRange" as const,
  from,
  to,
});

function periodData(
  month: string | null,
  dates: DateRange,
  comparison: DateRange | null,
  available: DateRange = { from: "2025-06-03", to: "2026-12-17" },
) {
  return {
    period: {
      __typename: "ResolvedPeriod" as const,
      month,
      range: range(dates.from, dates.to),
      comparisonRange: comparison
        ? range(comparison.from, comparison.to)
        : null,
    },
    me: {
      __typename: "Customer" as const,
      id: "customer-1",
      account: {
        __typename: "Account" as const,
        id: "account-1",
        availableRange: range(available.from, available.to),
      },
    },
  };
}

const DECEMBER = periodData(
  "2026-12",
  { from: "2026-12-01", to: "2026-12-17" },
  { from: "2026-11-01", to: "2026-11-17" },
);

const request = (period?: PeriodInput) => ({
  query: PeriodControlDocument,
  variables: period ? { period } : {},
});

// The default story answers every request the control can make, so clicking
// around in Storybook keeps working.
const ALL_PERIODS = [
  { request: request(), result: { data: DECEMBER }, maxUsageCount: 99 },
  {
    request: request({ month: "2026-12" }),
    result: { data: DECEMBER },
    maxUsageCount: 99,
  },
  {
    request: request({ month: "2026-11" }),
    result: {
      data: periodData(
        "2026-11",
        { from: "2026-11-01", to: "2026-11-30" },
        { from: "2026-10-01", to: "2026-10-31" },
      ),
    },
    maxUsageCount: 99,
  },
  {
    request: request({ range: "LAST_3_MONTHS" }),
    result: {
      data: periodData(
        null,
        { from: "2026-09-01", to: "2026-11-30" },
        { from: "2026-06-01", to: "2026-08-31" },
      ),
    },
    maxUsageCount: 99,
  },
  {
    request: request({ range: "LAST_12_MONTHS" }),
    result: {
      data: periodData(null, { from: "2025-12-01", to: "2026-11-30" }, null),
    },
    maxUsageCount: 99,
  },
];

const atUrl = (query: Record<string, string> = {}) => ({
  nextjs: {
    appDirectory: true,
    navigation: { pathname: "/overview", query },
  },
});

const meta = {
  title: "Layouts/PeriodControl",
  component: PeriodControl,
  parameters: { layout: "padded", ...atUrl(), mocks: ALL_PERIODS },
  decorators: [
    (Story, { parameters }) => (
      <MockedProvider mocks={parameters.mocks}>
        <Story />
      </MockedProvider>
    ),
  ],
} satisfies Meta<typeof PeriodControl>;

export default meta;
type Story = StoryObj<typeof meta>;

export const DefaultMonth: Story = {};

export const MonthFromUrl: Story = {
  name: "Month from the URL",
  parameters: atUrl({ month: "2026-11" }),
};

export const LastThreeMonths: Story = {
  parameters: atUrl({ range: "last-3-months" }),
};

export const NoEarlierData: Story = {
  name: "No earlier data to compare",
  parameters: atUrl({ range: "last-12-months" }),
};

export const NewAccount: Story = {
  name: "New account (earlier months disabled)",
  parameters: {
    mocks: [
      {
        request: request(),
        result: {
          data: periodData(
            "2026-12",
            { from: "2026-12-01", to: "2026-12-17" },
            null,
            { from: "2026-10-12", to: "2026-12-17" },
          ),
        },
      },
    ],
  },
};

export const Loading: Story = {
  parameters: {
    mocks: [
      { request: request(), result: { data: DECEMBER }, delay: Infinity },
    ],
  },
};

export const LoadFailed: Story = {
  parameters: {
    mocks: [{ request: request(), error: new Error("Network down") }],
  },
};

export const PeriodOutsideData: Story = {
  name: "Period outside the data (offers a reset)",
  parameters: {
    ...atUrl({ month: "2024-01" }),
    mocks: [
      {
        request: request({ month: "2024-01" }),
        result: {
          errors: [
            new GraphQLError("Period is outside the available data", {
              extensions: { code: "BAD_USER_INPUT" },
            }),
          ],
        },
      },
    ],
  },
};

export const Dark: Story = { globals: { theme: "dark" } };

export const Phone: Story = { globals: PHONE };

export const PhoneDark: Story = { globals: { ...PHONE, theme: "dark" } };

export const PhoneEarlierMonth: Story = {
  name: "Phone, earlier month from the URL",
  globals: PHONE,
  parameters: atUrl({ month: "2026-11" }),
};
