import { render, screen } from "@testing-library/react";
import { expect, it } from "vitest";

import OverviewPage from "../(app)/overview/page";

it("tells the guest there are no transactions yet", () => {
  render(<OverviewPage />);

  expect(screen.getByRole("status").textContent).toContain("no transactions");
});

// The menu owns sign out now, and the layout owns the main landmark.
it("has no sign-out button or main landmark of its own", () => {
  render(<OverviewPage />);

  expect(screen.queryByRole("button", { name: "Sign out" })).toBeNull();
  expect(screen.queryByRole("main")).toBeNull();
});
