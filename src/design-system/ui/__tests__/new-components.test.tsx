import { render, screen } from "@testing-library/react";
import { Landmark } from "lucide-react";
import { describe, expect, it } from "vitest";
import { Alert } from "../alert";
import { Badge } from "../badge";
import { CategoryIcon } from "../category-icon";
import { Field, Select, TextInput } from "../field";

describe("Alert mockup alignment", () => {
  it("error title is normal text colour, only the icon is red", () => {
    render(<Alert title="Could not load" />);
    expect(screen.getByText("Could not load").className).toContain("text-text");
    expect(screen.getByText("Could not load").className).not.toContain(
      "text-up",
    );
  });

  it("centered stacks and centres the content", () => {
    render(<Alert centered tone="empty" title="Nothing" />);
    expect(screen.getByRole("status").className).toContain("text-center");
  });

  it("info tone is a status notice with no retry", () => {
    render(<Alert tone="info" title="Pending" onRetry={() => {}} />);
    expect(screen.getByRole("status").textContent).toContain("Pending");
    expect(screen.queryByRole("button")).toBeNull();
  });
});

describe("Badge", () => {
  it("renders its text", () => {
    render(<Badge>Pending</Badge>);
    expect(screen.getByText("Pending").className).toContain("rounded-full");
  });
});

describe("CategoryIcon", () => {
  it("is hidden from assistive tech", () => {
    const { container } = render(<CategoryIcon icon={Landmark} />);
    expect(container.firstElementChild?.getAttribute("aria-hidden")).toBe(
      "true",
    );
  });

  it("large size is bigger", () => {
    const { container } = render(<CategoryIcon icon={Landmark} size="large" />);
    expect(container.firstElementChild?.className).toContain("size-12");
  });
});

describe("Field", () => {
  it("labels the input by its label text", () => {
    render(
      <Field label="Search">
        <TextInput />
      </Field>,
    );
    expect(screen.getByLabelText("Search")).toBeTruthy();
  });

  it("labels a select", () => {
    render(
      <Field label="Category">
        <Select>
          <option>All</option>
        </Select>
      </Field>,
    );
    expect(screen.getByRole("combobox", { name: "Category" })).toBeTruthy();
  });

  it("has a 44px minimum height", () => {
    const { container } = render(
      <Field label="Search">
        <TextInput />
      </Field>,
    );
    expect(container.firstElementChild?.className).toContain("min-h-11");
  });

  it("gives the select itself a 44px tap height over the field border", () => {
    render(
      <Field label="Category">
        <Select>
          <option>All</option>
        </Select>
      </Field>,
    );
    const select = screen.getByRole("combobox", { name: "Category" });
    expect(select.className).toContain("min-h-11");
    expect(select.className).toContain("-my-px");
  });
});
