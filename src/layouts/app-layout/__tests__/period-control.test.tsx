import { MockedProvider } from "@apollo/client/testing/react";
import { GraphQLError } from "graphql";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  PeriodControlDocument,
  type PeriodInput,
} from "@/__generated__/graphql";
import { PeriodControl } from "../period-control";

const { push, searchParams } = vi.hoisted(() => ({
  push: vi.fn(),
  searchParams: { current: new URLSearchParams() },
}));
vi.mock("next/navigation", () => ({
  usePathname: () => "/overview",
  useRouter: () => ({ push }),
  useSearchParams: () => searchParams.current,
}));

const AVAILABLE = { from: "2026-10-05", to: "2026-12-17" };

type PeriodResult = {
  month: string | null;
  range: { from: string; to: string };
  comparisonRange: { from: string; to: string } | null;
};

const DECEMBER: PeriodResult = {
  month: "2026-12",
  range: { from: "2026-12-01", to: "2026-12-17" },
  comparisonRange: { from: "2026-11-01", to: "2026-11-17" },
};

function periodMock(
  period: PeriodInput | null,
  result: PeriodResult | { error: Error } | { code: string },
) {
  const request = {
    query: PeriodControlDocument,
    variables: period ? { period } : {},
  };
  if ("error" in result) return { request, error: result.error };
  if ("code" in result) {
    return {
      request,
      result: {
        errors: [
          new GraphQLError("Bad period", {
            extensions: { code: result.code },
          }),
        ],
      },
    };
  }
  return {
    request,
    result: {
      data: {
        period: {
          __typename: "ResolvedPeriod",
          ...result,
          range: { __typename: "DateRange", ...result.range },
          comparisonRange: result.comparisonRange
            ? { __typename: "DateRange", ...result.comparisonRange }
            : null,
        },
        me: {
          __typename: "Customer",
          id: "customer-1",
          account: {
            __typename: "Account",
            id: "account-1",
            availableRange: { __typename: "DateRange", ...AVAILABLE },
          },
        },
      },
    },
  };
}

function renderAt(search: string, mocks: ReturnType<typeof periodMock>[]) {
  searchParams.current = new URLSearchParams(search);
  return render(
    <MockedProvider mocks={mocks}>
      <PeriodControl />
    </MockedProvider>,
  );
}

const monthBar = () => screen.getByRole("group", { name: "Choose a month" });
const pressed = (name: string) =>
  screen.getByRole("button", { name }).getAttribute("aria-pressed");

describe("PeriodControl", () => {
  beforeEach(() => {
    push.mockReset();
  });

  it("shows the default period with its dates and comparison dates", async () => {
    renderAt("", [periodMock(null, DECEMBER)]);
    expect(
      await screen.findByRole("heading", { name: "December 2026" }),
    ).toBeTruthy();
    expect(
      screen.getByText(
        "1 Dec 2026 to 17 Dec 2026, compared with 1 Nov 2026 to 17 Nov 2026",
      ),
    ).toBeTruthy();
    expect(pressed("Dec 2026")).toBe("true");
    expect(pressed("Nov 2026")).toBe("false");
  });

  it("explains what the period control is for", async () => {
    renderAt("", [periodMock(null, DECEMBER)]);
    const section = await screen.findByRole("region", {
      name: "Choose a period",
    });
    expect(
      within(section).getByText("Pick a month, or the last 3 or 12 months."),
    ).toBeTruthy();
  });

  it("scrolls the month bar a page at a time with the arrows", async () => {
    renderAt("", [periodMock(null, DECEMBER)]);
    await screen.findByRole("heading", { name: "December 2026" });
    const bar = monthBar();
    const scrollBy = vi.fn();
    Object.defineProperties(bar, {
      clientWidth: { value: 200 },
      scrollWidth: { value: 600 },
      scrollLeft: { value: 400, writable: true },
      scrollBy: { value: scrollBy },
    });
    fireEvent.scroll(bar);

    expect(
      screen
        .getByRole("button", { name: "Later months" })
        .hasAttribute("disabled"),
    ).toBe(true);
    fireEvent.click(screen.getByRole("button", { name: "Earlier months" }));
    expect(scrollBy).toHaveBeenCalledWith({ left: -200 });
  });

  it("offers 12 months and disables those before the data starts", async () => {
    renderAt("", [periodMock(null, DECEMBER)]);
    await screen.findByRole("heading", { name: "December 2026" });
    const months = within(monthBar()).getAllByRole("button");
    expect(months).toHaveLength(12);
    expect(
      months
        .filter((button) => !(button as HTMLButtonElement).disabled)
        .map((button) => button.textContent),
    ).toEqual(["Oct 2026", "Nov 2026", "Dec 2026"]);
  });

  it("shows the month in the URL", async () => {
    renderAt("?month=2026-11", [
      periodMock(
        { month: "2026-11" },
        {
          month: "2026-11",
          range: { from: "2026-11-01", to: "2026-11-30" },
          comparisonRange: { from: "2026-10-05", to: "2026-10-31" },
        },
      ),
    ]);
    expect(
      await screen.findByRole("heading", { name: "November 2026" }),
    ).toBeTruthy();
    expect(pressed("Nov 2026")).toBe("true");
    expect(pressed("Dec 2026")).toBe("false");
  });

  it("shows the range in the URL", async () => {
    renderAt("?range=last-3-months", [
      periodMock(
        { range: "LAST_3_MONTHS" },
        {
          month: null,
          range: { from: "2026-10-05", to: "2026-11-30" },
          comparisonRange: null,
        },
      ),
    ]);
    expect(
      await screen.findByRole("heading", { name: "Last 3 months" }),
    ).toBeTruthy();
    expect(pressed("Last 3 months")).toBe("true");
    expect(pressed("Last 12 months")).toBe("false");
    for (const month of within(monthBar()).getAllByRole("button")) {
      expect(month.getAttribute("aria-pressed")).toBe("false");
    }
  });

  it("says when there is no earlier data to compare", async () => {
    renderAt("", [periodMock(null, { ...DECEMBER, comparisonRange: null })]);
    expect(
      await screen.findByText(
        "1 Dec 2026 to 17 Dec 2026. No earlier data to compare",
      ),
    ).toBeTruthy();
  });

  it("puts a chosen month in the URL and keeps the other params", async () => {
    renderAt("?q=coffee", [periodMock(null, DECEMBER)]);
    fireEvent.click(await screen.findByRole("button", { name: "Oct 2026" }));
    expect(push).toHaveBeenCalledWith("/overview?q=coffee&month=2026-10", {
      scroll: false,
    });
  });

  it("puts a chosen range in the URL in place of the month", async () => {
    renderAt("?month=2026-12", [periodMock({ month: "2026-12" }, DECEMBER)]);
    fireEvent.click(
      await screen.findByRole("button", { name: "Last 12 months" }),
    );
    expect(push).toHaveBeenCalledWith("/overview?range=last-12-months", {
      scroll: false,
    });
  });

  it("shows an error with a retry when the period fails to load", async () => {
    renderAt("", [
      periodMock(null, { error: new Error("Network down") }),
      periodMock(null, DECEMBER),
    ]);
    const alert = await screen.findByRole("alert");
    expect(within(alert).getByText("Couldn't load the period")).toBeTruthy();
    fireEvent.click(within(alert).getByRole("button", { name: "Try again" }));
    expect(
      await screen.findByRole("heading", { name: "December 2026" }),
    ).toBeTruthy();
  });

  it("offers a reset when the period in the URL is outside the data", async () => {
    renderAt("?month=2025-01&q=coffee", [
      periodMock({ month: "2025-01" }, { code: "BAD_USER_INPUT" }),
    ]);
    const alert = await screen.findByRole("alert");
    expect(
      within(alert).getByText("There's no data for this period"),
    ).toBeTruthy();
    fireEvent.click(
      within(alert).getByRole("button", { name: "Show the default period" }),
    );
    expect(push).toHaveBeenCalledWith("/overview?q=coffee", { scroll: false });
  });
});
