import { expect, type Page, test } from "@playwright/test";
import { signInAsGuest } from "./helpers";

const ROUNDED_MONEY = /^-?R\d{1,3}(\s\d{3})*$/;
const SHARE = /^(Under 1%|\d{1,3}%)$/;

const mainInsight = (page: Page) =>
  page.getByRole("region", { name: "Main insight" });

const categorySection = (page: Page) =>
  page.getByRole("region", { name: "Spending by category" });

const moneyOut = (page: Page) =>
  page
    .locator("dt", { hasText: /^Money out$/ })
    .locator("xpath=following-sibling::dd");

const payments = (page: Page) =>
  page
    .locator("dt", { hasText: /^Payments$/ })
    .locator("xpath=following-sibling::dd");

test.beforeEach(async ({ page }) => {
  await signInAsGuest(page);
  await expect(page).toHaveURL("/overview");
});

test("shows the main insight on the Overview", async ({ page }) => {
  const insight = mainInsight(page);
  await expect(insight.getByRole("heading", { level: 2 })).toHaveText(
    /^You spent (R[\d\s]+ (more|less) than .+, (mostly on|led by) [a-z ]+|about the same as .+|the most on [a-z ]+)$/,
  );
  await expect(insight.getByRole("link", { name: "See why" })).toBeVisible();
});

test("See why opens Insights for the same period", async ({ page }) => {
  await page.getByRole("button", { name: "Last 3 months" }).click();
  await expect(page).toHaveURL("/overview?range=last-3-months");

  await mainInsight(page).getByRole("link", { name: "See why" }).click();
  await expect(page).toHaveURL("/insights?range=last-3-months");
  await expect(page.getByRole("heading", { name: "Insights" })).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Biggest rises" }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Biggest falls" }),
  ).toBeVisible();
});

test("category totals add up to money out on the Overview", async ({
  page,
}) => {
  await expect(moneyOut(page)).toHaveText(ROUNDED_MONEY);
  await expect(payments(page)).toHaveText(/^\d+$/);
  const spent = await moneyOut(page).textContent();
  const count = await payments(page).textContent();

  await mainInsight(page).getByRole("link", { name: "See why" }).click();
  await expect(page).toHaveURL("/insights");
  await expect(categorySection(page)).toContainText(
    `${spent} across ${count} payments`,
  );
});

test("shows the spending by category as a table", async ({ page }) => {
  await page.goto("/insights");
  const section = categorySection(page);
  await expect(section.getByRole("link").first()).toHaveAttribute(
    "href",
    /^\/transactions\?.*type=out&category=[a-z-]+$/,
  );

  await section.getByRole("button", { name: "View as table" }).click();
  const table = section.getByRole("table", { name: "Spending by category" });
  await expect(table).toBeVisible();
  const first = table.getByRole("row").nth(1);
  const cells = first.getByRole("cell");
  await expect(first.getByRole("rowheader")).toHaveText(/\S/);
  await expect(cells.nth(0)).toHaveText(SHARE);
  await expect(cells.nth(1)).toHaveText(/^\d+$/);
  await expect(cells.nth(2)).toHaveText(ROUNDED_MONEY);

  await section.getByRole("button", { name: "View as chart" }).click();
  await expect(table).toHaveCount(0);
});
