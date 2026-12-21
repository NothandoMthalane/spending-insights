import { fireEvent, render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";

import { PageError } from "../page-error";

it("says something went wrong, and Try again calls onRetry", () => {
  const onRetry = vi.fn();
  render(<PageError onRetry={onRetry} />);

  expect(
    screen.getByRole("heading", { level: 1, name: "Something went wrong" }),
  ).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "Try again" }));
  expect(onRetry).toHaveBeenCalledOnce();
});

it("links to Overview", () => {
  render(<PageError onRetry={() => {}} />);
  expect(
    screen.getByRole("link", { name: "Go to Overview" }).getAttribute("href"),
  ).toBe("/overview");
});
