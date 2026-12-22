import { render, screen, within } from "@testing-library/react";
import type { ReactNode } from "react";
import { expect, it, vi } from "vitest";

import OverviewPage from "../(app)/overview/page";

vi.mock("@/layouts/app-layout/period-control", () => ({
  PeriodControl: () => <section aria-label="Period" />,
}));

vi.mock("@/features/overview/overview-module", () => ({
  OverviewModule: ({ periodControl }: { periodControl: ReactNode }) => (
    <div data-testid="overview-module">{periodControl}</div>
  ),
}));

it("renders the Overview module with the period control in its slot", () => {
  render(<OverviewPage />);

  expect(
    within(screen.getByTestId("overview-module")).getByRole("region", {
      name: "Period",
    }),
  ).toBeTruthy();
});

// The menu owns sign out, and the layout owns the main landmark.
it("has no sign-out button or main landmark of its own", () => {
  render(<OverviewPage />);

  expect(screen.queryByRole("button", { name: "Sign out" })).toBeNull();
  expect(screen.queryByRole("main")).toBeNull();
});
