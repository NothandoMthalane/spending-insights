import { expect, type Page, test } from "@playwright/test";
import { mainMenu, signInAsGuest, signInAsScenario } from "./helpers";

const OVERDRAWN = /overdrawn/i;
const NEW_CUSTOMER = /new customer/i;

const card = (page: Page) => page.getByRole("region", { name: "Transactions" });

const rows = (page: Page) =>
  card(page).locator('a[href^="/transactions/"]').filter({ visible: true });

const details = (page: Page) =>
  page.getByRole("region", { name: "Transaction details" });

const field = (page: Page, label: string) =>
  details(page)
    .locator("dt", { hasText: new RegExp(`^${label}$`) })
    .locator("xpath=following-sibling::dd");

const backLink = (page: Page) =>
  page.getByRole("link", { name: "Back to transactions" });

const rowContaining = (page: Page, text: string) =>
  card(page)
    .locator("tr, li")
    .filter({ has: page.locator('a[href^="/transactions/"]') })
    .filter({ hasText: text })
    .filter({ visible: true })
    .first();

test("goes from sign-in to a transaction and back with the filters kept", async ({
  page,
}) => {
  await signInAsGuest(page);
  await expect(page).toHaveURL("/overview");
  await expect(
    page.getByRole("region", { name: "Main insight" }),
  ).toBeVisible();

  await mainMenu(page).getByRole("link", { name: "Insights" }).click();
  await expect(page).toHaveURL("/insights");

  const categories = page.getByRole("region", {
    name: "Spending by category",
  });
  const category = categories.getByRole("link").first();
  await expect(category).toHaveAttribute(
    "href",
    /^\/transactions\?.*type=out&category=[a-z-]+$/,
  );
  await category.click();
  await expect(page).toHaveURL(/^[^?]*\/transactions\?.*category=[a-z-]+$/);
  const filtered = page.url();
  await expect(card(page).getByRole("heading", { level: 2 })).toHaveText(
    /^\d+ transactions?$/,
  );

  const row = rows(page).first();
  const merchant = (await row.innerText()).split("\n")[0];
  await row.click();

  await expect(page).toHaveURL(/\/transactions\/[^/?]+\?from=/);
  await expect(
    page.getByRole("heading", { level: 1, name: merchant }),
  ).toBeVisible();
  for (const label of [
    "Type",
    "Account",
    "Date",
    "Posting date",
    "Description",
    "Details",
    "Category",
  ]) {
    await expect(field(page, label)).toHaveText(/\S/);
  }
  await expect(field(page, "Account")).toHaveText("Main Account");

  await backLink(page).click();
  await expect(page).toHaveURL(filtered);
  await expect(rows(page).first()).toBeVisible();
});

test("selecting anywhere on a row opens its details", async ({ page }) => {
  await signInAsGuest(page, "/sign-in?returnTo=%2Ftransactions");
  await expect(page).toHaveURL("/transactions");

  const row = rows(page)
    .first()
    .locator("xpath=ancestor::*[self::tr or self::li][1]");
  const box = await row.boundingBox();
  if (!box) throw new Error("The row has no size");
  await row.click({ position: { x: box.width - 16, y: box.height / 2 } });

  await expect(page).toHaveURL(/\/transactions\/[^/?]+$/);
  await expect(details(page)).toBeVisible();
});

test("a row opens by keyboard", async ({ page }) => {
  await signInAsGuest(page, "/sign-in?returnTo=%2Ftransactions");
  await expect(page).toHaveURL("/transactions");

  await rows(page).first().focus();
  await expect(rows(page).first()).toBeFocused();
  await page.keyboard.press("Enter");

  await expect(page).toHaveURL(/\/transactions\/[^/?]+$/);
  await expect(details(page)).toBeVisible();
});

test("a pending payment says it is pending and counts against the balance", async ({
  page,
}) => {
  await signInAsScenario(page, OVERDRAWN, "/sign-in?returnTo=%2Ftransactions");
  await expect(page).toHaveURL("/transactions");

  await rowContaining(page, "Pending").click();

  await expect(page).toHaveURL(/\/transactions\/[^/?]+$/);
  await expect(
    details(page).getByText("Pending", { exact: true }).first(),
  ).toBeVisible();
  await expect(field(page, "Posting date")).toHaveText("Pending");
  await expect(
    details(page).getByText(
      "This payment already counts against your available balance.",
    ),
  ).toBeVisible();
});

test("a declined payment shows the Declined badge", async ({ page }) => {
  await signInAsScenario(page, OVERDRAWN, "/sign-in?returnTo=%2Ftransactions");
  await expect(page).toHaveURL("/transactions");

  await rowContaining(page, "Declined").click();

  await expect(page).toHaveURL(/\/transactions\/[^/?]+$/);
  await expect(
    details(page).getByText("Declined", { exact: true }).first(),
  ).toBeVisible();
  await expect(field(page, "Posting date")).toHaveCount(0);
});

test("an unknown transaction shows Page not found", async ({ page }) => {
  await signInAsGuest(page);

  await page.goto("/transactions/no-such-transaction");

  await expect(
    page.getByRole("heading", { level: 1, name: "Page not found" }),
  ).toBeVisible();
});

test("a customer can't open another customer's transaction", async ({
  page,
}) => {
  await signInAsGuest(page, "/sign-in?returnTo=%2Ftransactions");
  await expect(page).toHaveURL("/transactions");
  const href = await rows(page).first().getAttribute("href");
  if (!href) throw new Error("The first row has no link");
  await page.goto(href);
  await expect(details(page)).toBeVisible();

  await signInAsScenario(
    page,
    OVERDRAWN,
    `/sign-in?returnTo=${encodeURIComponent(href)}`,
  );

  await expect(page).toHaveURL(href);
  await expect(
    page.getByRole("heading", { level: 1, name: "Page not found" }),
  ).toBeVisible();
  await expect(details(page)).toHaveCount(0);

  await signInAsScenario(
    page,
    NEW_CUSTOMER,
    `/sign-in?returnTo=${encodeURIComponent(href)}`,
  );
  await expect(
    page.getByRole("heading", { level: 1, name: "Page not found" }),
  ).toBeVisible();
});
