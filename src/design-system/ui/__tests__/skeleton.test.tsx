import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Skeleton } from "../skeleton";

describe("Skeleton", () => {
  it("is aria-hidden and uses motion-safe animation", () => {
    const { container } = render(<Skeleton className="h-4" />);
    const el = container.firstElementChild as HTMLElement;
    expect(el.getAttribute("aria-hidden")).toBe("true");
    expect(el.className).toContain("motion-safe:animate-pulse");
    expect(el.className.split(/\s+/)).not.toContain("animate-pulse");
  });
});
