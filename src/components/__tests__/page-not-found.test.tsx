import { render, screen } from "@testing-library/react";
import { expect, it } from "vitest";

import { PageNotFound } from "../page-not-found";

it("says the page was not found and links to Overview", () => {
  render(<PageNotFound />);
  expect(
    screen.getByRole("heading", { level: 1, name: "Page not found" }),
  ).toBeTruthy();
  expect(
    screen.getByRole("link", { name: "Go to Overview" }).getAttribute("href"),
  ).toBe("/overview");
});
