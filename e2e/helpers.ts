import { expect, type Page } from "@playwright/test";

export function mainMenu(page: Page) {
  return page.getByRole("navigation", { name: "Main" });
}

export async function signInAsGuest(page: Page, path = "/sign-in") {
  await page.goto(path);
  await page.getByRole("button", { name: "Continue as guest" }).click();
  await page.waitForURL((url) => url.pathname !== "/sign-in");
}

export async function expectCurrentPage(page: Page, label: string) {
  const menu = mainMenu(page);
  await expect(menu.getByRole("link", { name: label })).toHaveAttribute(
    "aria-current",
    "page",
  );
  await expect(menu.locator('[aria-current="page"]')).toHaveCount(1);
}

export async function signInAsScenario(
  page: Page,
  description: RegExp,
  path = "/sign-in",
) {
  await page.context().clearCookies();
  await page.goto(path);
  await page.getByRole("button", { name: description }).click();
  await page.waitForURL((url) => url.pathname !== "/sign-in");
}

export function tabKey(browserName: string) {
  return browserName === "webkit" && process.platform === "darwin"
    ? "Alt+Tab"
    : "Tab";
}
