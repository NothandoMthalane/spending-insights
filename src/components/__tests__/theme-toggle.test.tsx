import { renderToString } from "react-dom/server";
import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { ThemeProvider } from "../theme-provider";
import { ThemeToggle } from "../theme-toggle";

function mockDeviceScheme(scheme: "light" | "dark") {
  Object.defineProperty(window, "matchMedia", {
    writable: true,
    configurable: true,
    value: (query: string) => ({
      matches: query.includes("dark") ? scheme === "dark" : false,
      media: query,
      onchange: null,
      addEventListener: () => {},
      removeEventListener: () => {},
      addListener: () => {},
      removeListener: () => {},
      dispatchEvent: () => false,
    }),
  });
}

function renderToggle(showLabel = false) {
  return render(
    <ThemeProvider>
      <ThemeToggle showLabel={showLabel} />
    </ThemeProvider>,
  );
}

describe("ThemeToggle", () => {
  beforeEach(() => {
    localStorage.clear();
    document.documentElement.removeAttribute("data-theme");
    document.documentElement.removeAttribute("style");
  });

  it("offers light mode when nothing is stored and the device is dark", () => {
    mockDeviceScheme("dark");
    renderToggle();
    expect(screen.getByRole("button", { name: "Light mode" })).toBeTruthy();
  });

  it("offers dark mode when nothing is stored and the device is light", () => {
    mockDeviceScheme("light");
    renderToggle();
    expect(screen.getByRole("button", { name: "Dark mode" })).toBeTruthy();
  });

  it("stored choice beats the device", () => {
    mockDeviceScheme("dark");
    localStorage.setItem("theme", "light");
    renderToggle();
    expect(screen.getByRole("button", { name: "Dark mode" })).toBeTruthy();
  });

  it("a junk stored value falls back to the device setting", () => {
    mockDeviceScheme("dark");
    localStorage.setItem("theme", "purple");
    renderToggle();
    expect(screen.getByRole("button", { name: "Light mode" })).toBeTruthy();
  });

  it("clicking switches the theme, sets data-theme on <html> and stores it", () => {
    mockDeviceScheme("light");
    renderToggle();
    fireEvent.click(screen.getByRole("button", { name: "Dark mode" }));
    expect(document.documentElement.dataset.theme).toBe("dark");
    expect(localStorage.getItem("theme")).toBe("dark");
    expect(screen.getByRole("button", { name: "Light mode" })).toBeTruthy();
  });

  it("clicking twice returns to the first theme", () => {
    mockDeviceScheme("light");
    renderToggle();
    fireEvent.click(screen.getByRole("button", { name: "Dark mode" }));
    fireEvent.click(screen.getByRole("button", { name: "Light mode" }));
    expect(document.documentElement.dataset.theme).toBe("light");
    expect(screen.getByRole("button", { name: "Dark mode" })).toBeTruthy();
  });

  it("showLabel shows the text, otherwise the name is only an aria-label", () => {
    mockDeviceScheme("light");
    const { unmount } = renderToggle(true);
    expect(screen.getByRole("button").textContent).toBe("Dark mode");
    unmount();
    renderToggle(false);
    const button = screen.getByRole("button", { name: "Dark mode" });
    expect(button.textContent).toBe("");
    expect(button.getAttribute("aria-label")).toBe("Dark mode");
  });

  it("first server render matches the placeholder", () => {
    mockDeviceScheme("light");
    const html = renderToString(
      <ThemeProvider>
        <ThemeToggle />
      </ThemeProvider>,
    );
    expect(html).toContain('aria-label="Change theme"');
  });
});
