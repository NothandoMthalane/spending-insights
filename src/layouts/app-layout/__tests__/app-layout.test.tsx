import { render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { AppLayout } from "../app-layout";

const { usePathname, useSearchParams } = vi.hoisted(() => ({
  usePathname: vi.fn(),
  useSearchParams: vi.fn(),
}));
vi.mock("next/navigation", () => ({ usePathname, useSearchParams }));

function renderAt(pathname: string, search = "") {
  usePathname.mockReturnValue(pathname);
  useSearchParams.mockReturnValue(new URLSearchParams(search));
  return render(
    <AppLayout>
      <h1>Page content</h1>
    </AppLayout>,
  );
}

const menus = () => screen.getAllByRole("navigation", { name: "Main" });

describe("AppLayout", () => {
  beforeEach(() => {
    usePathname.mockReset();
  });

  it("renders the page inside the main landmark", () => {
    renderAt("/overview");
    expect(
      within(screen.getByRole("main")).getByRole("heading", {
        name: "Page content",
      }),
    ).toBeTruthy();
  });

  it("links the app name to Overview in the top bar and the sidebar", () => {
    renderAt("/transactions");
    const brandLinks = screen.getAllByRole("link", {
      name: "Spending Insights",
    });
    expect(brandLinks.map((link) => link.getAttribute("href"))).toEqual([
      "/overview",
      "/overview",
    ]);
  });

  it("links to Overview, Insights and Transactions in each menu", () => {
    renderAt("/overview");
    expect(menus()).toHaveLength(2);
    for (const menu of menus()) {
      const links = within(menu).getAllByRole("link");
      expect(links.map((link) => link.textContent)).toEqual([
        "Overview",
        "Insights",
        "Transactions",
      ]);
      expect(links.map((link) => link.getAttribute("href"))).toEqual([
        "/overview",
        "/insights",
        "/transactions",
      ]);
    }
  });

  it("carries the period to the other pages, but not page filters", () => {
    renderAt("/transactions", "?month=2026-11&q=coffee");
    for (const menu of menus()) {
      expect(
        within(menu)
          .getAllByRole("link")
          .map((link) => link.getAttribute("href")),
      ).toEqual([
        "/overview?month=2026-11",
        "/insights?month=2026-11",
        "/transactions?month=2026-11",
      ]);
    }
  });

  it("does not carry a malformed period", () => {
    renderAt("/overview", "?range=soon");
    expect(
      within(menus()[0])
        .getByRole("link", { name: "Insights" })
        .getAttribute("href"),
    ).toBe("/insights");
  });

  it("marks only the current page in each menu", () => {
    renderAt("/insights");
    for (const menu of menus()) {
      const current = within(menu)
        .getAllByRole("link")
        .filter((link) => link.getAttribute("aria-current") === "page");
      expect(current.map((link) => link.textContent)).toEqual(["Insights"]);
    }
  });

  it("marks the section for a page inside it", () => {
    renderAt("/transactions/tx-123");
    const [menu] = menus();
    expect(
      within(menu)
        .getByRole("link", { name: "Transactions" })
        .getAttribute("aria-current"),
    ).toBe("page");
  });

  it("does not mark a section for a path that only starts with its name", () => {
    renderAt("/overviewer");
    for (const link of within(menus()[0]).getAllByRole("link")) {
      expect(link.getAttribute("aria-current")).toBeNull();
    }
  });

  it("marks nothing on an unknown page", () => {
    renderAt("/no-such-page");
    for (const menu of menus()) {
      for (const link of within(menu).getAllByRole("link")) {
        expect(link.getAttribute("aria-current")).toBeNull();
      }
    }
  });

  it("offers sign out as a form that posts to the sign-out route", () => {
    renderAt("/overview");
    const buttons = screen.getAllByRole("button", { name: "Sign out" });
    expect(buttons.length).toBeGreaterThan(0);
    for (const button of buttons) {
      expect(button.getAttribute("type")).toBe("submit");
      const form = button.closest("form");
      expect(form?.getAttribute("method")).toBe("post");
      expect(form?.getAttribute("action")).toBe("/api/auth/sign-out");
    }
  });

  it("offers a theme toggle", () => {
    renderAt("/overview");
    expect(
      screen.getAllByRole("button", { name: /mode|change theme/i }).length,
    ).toBeGreaterThan(0);
  });

  it("starts with a skip link to the main content", () => {
    renderAt("/overview");
    const skip = screen.getAllByRole("link")[0];
    expect(skip.textContent).toBe("Skip to content");
    expect(skip.getAttribute("href")).toBe(
      `#${screen.getByRole("main").getAttribute("id")}`,
    );
  });
});
