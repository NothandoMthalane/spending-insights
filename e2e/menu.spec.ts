import { expect, test } from "@playwright/test";
import { expectCurrentPage, mainMenu, signInAsGuest } from "./helpers";

test.beforeEach(async ({ page }) => {
  await signInAsGuest(page);
  await expect(page).toHaveURL("/overview");
});

// Insights and Transactions are linked before their pages exist, so these
// journeys check navigation to them, and the current-page mark on Overview.
test("the menu marks the current page and navigates", async ({ page }) => {
  await expectCurrentPage(page, "Overview");

  await mainMenu(page).getByRole("link", { name: "Insights" }).click();
  await expect(page).toHaveURL("/insights");

  await mainMenu(page).getByRole("link", { name: "Transactions" }).click();
  await expect(page).toHaveURL("/transactions");

  await mainMenu(page).getByRole("link", { name: "Overview" }).click();
  await expect(page).toHaveURL("/overview");
  await expectCurrentPage(page, "Overview");
});

test("the menu works by keyboard", async ({ page, browserName }) => {
  // Safari on macOS moves Tab between form controls only; Option+Tab reaches
  // links too, as a Safari keyboard user would press.
  const tab =
    browserName === "webkit" && process.platform === "darwin"
      ? "Alt+Tab"
      : "Tab";
  const target = mainMenu(page).getByRole("link", { name: "Insights" });

  // Tab from the top of the page until the link has focus. The cap stops a
  // broken tab order from looping forever.
  for (let presses = 0; presses < 20; presses++) {
    await page.keyboard.press(tab);
    if (await target.evaluate((el) => el === document.activeElement)) break;
  }
  await expect(target).toBeFocused();

  await page.keyboard.press("Enter");
  await expect(page).toHaveURL("/insights");
});
