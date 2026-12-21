import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Button, buttonVariants } from "../button";

describe("Button", () => {
  it("defaults to the outline look and min-h-11", () => {
    render(<Button>Save</Button>);
    const button = screen.getByRole("button", { name: "Save" });
    expect(button.className).toContain("min-h-11");
    expect(button.className).toContain("border-field");
    expect(button.className).toContain("bg-card");
  });

  it("primary uses on-primary text", () => {
    render(<Button variant="primary">Save</Button>);
    const button = screen.getByRole("button", { name: "Save" });
    expect(button.className).toContain("bg-primary");
    expect(button.className).toContain("text-on-primary");
  });

  it("icon size has a min 44px width", () => {
    render(<Button size="icon" aria-label="Close" />);
    const button = screen.getByRole("button", { name: "Close" });
    expect(button.className).toContain("min-w-11");
    expect(button.className).toContain("min-h-11");
  });

  it("buttonVariants gives an anchor the same classes", () => {
    const classes = buttonVariants({ variant: "primary" });
    render(
      <a href="/why" className={classes}>
        See why
      </a>,
    );
    expect(screen.getByRole("link", { name: "See why" }).className).toBe(
      classes,
    );
  });

  it.each(["outline", "primary", "link"] as const)(
    "%s variant keeps text-body next to its colour",
    (variant) => {
      render(<Button variant={variant}>Go</Button>);
      expect(screen.getByRole("button").className).toContain("text-body");
    },
  );

  it("an icon button without aria-label is a type error", () => {
    // @ts-expect-error size="icon" requires aria-label
    render(<Button size="icon" />);
  });
});
