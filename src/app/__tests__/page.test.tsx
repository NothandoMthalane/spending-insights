import { render, screen } from "@testing-library/react";
import { expect, it } from "vitest";

import HomePage from "../page";

it("shows the app name", () => {
  render(<HomePage />);

  expect(screen.getByRole("heading", { level: 1 }).textContent).toBe(
    "Spending Insights",
  );
});
