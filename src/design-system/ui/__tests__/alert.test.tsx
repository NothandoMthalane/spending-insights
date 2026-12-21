import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { Alert } from "../alert";

describe("Alert", () => {
  it("error uses role alert with the title", () => {
    render(<Alert title="Could not load">Try later</Alert>);
    const alert = screen.getByRole("alert");
    expect(alert.textContent).toContain("Could not load");
    expect(alert.textContent).toContain("Try later");
  });

  it("error title keeps its size next to its colour", () => {
    render(<Alert title="Could not load" />);
    const title = screen.getByText("Could not load");
    expect(title.className).toContain("text-h3");
    expect(title.className).toContain("text-text");
  });

  it("empty uses role status", () => {
    render(<Alert tone="empty" title="Nothing here" />);
    expect(screen.getByRole("status").textContent).toContain("Nothing here");
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("no retry button without onRetry", () => {
    render(<Alert title="Could not load" />);
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("retry button calls onRetry when clicked", () => {
    const onRetry = vi.fn();
    render(<Alert title="Could not load" onRetry={onRetry} />);
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  // jsdom does not turn Enter into a click, so this checks what makes the
  // browser do it: a focusable native button, not a div with a handler.
  it("retry button is operable by keyboard (Enter)", () => {
    render(<Alert title="Could not load" onRetry={() => {}} />);
    const button = screen.getByRole("button", { name: "Try again" });
    expect(button.tagName).toBe("BUTTON");
    expect(button).toHaveProperty("type", "button");
    button.focus();
    expect(document.activeElement).toBe(button);
  });

  it("retryLabel overrides the default text", () => {
    render(<Alert title="x" onRetry={() => {}} retryLabel="Reload chart" />);
    expect(screen.getByRole("button", { name: "Reload chart" })).toBeTruthy();
  });
});
