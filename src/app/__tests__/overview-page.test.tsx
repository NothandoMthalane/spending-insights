import { render, screen } from "@testing-library/react";
import { expect, it } from "vitest";

import OverviewPage from "../overview/page";

it("tells the guest there are no transactions yet and offers sign out", () => {
  render(<OverviewPage />);

  expect(screen.getByRole("status").textContent).toContain("no transactions");
  expect(screen.getByRole("button", { name: "Sign out" })).toBeTruthy();
});
