import { expect, type Page, test } from "@playwright/test";
import { mainMenu, signInAsGuest } from "./helpers";

const monthBar = (page: Page) =>
  page.getByRole("group", { name: "Choose a month" });

const periodHeading = (page: Page) =>
  page.getByRole("heading", { level: 2 }).first();

test.beforeEach(async ({ page }) => {
  await signInAsGuest(page);
  await expect(page).toHaveURL("/overview");
  await expect(monthBar(page).getByRole("button")).toHaveCount(12);
});

// The guest's data moves with today's date, so the journeys pick months by
// position in the bar rather than by name.
test("choosing a month puts it in the URL and survives a refresh", async ({
  page,
}) => {
  const previousMonth = monthBar(page).getByRole("button").nth(10);
  const name = (await previousMonth.innerText()).replace(/\s+/, " ");
  const [shortMonth, year] = name.split(" ");

  await previousMonth.click();
  await expect(page).toHaveURL(/\/overview\?month=\d{4}-\d{2}$/);
  await expect(previousMonth).toHaveAttribute("aria-pressed", "true");
  await expect(periodHeading(page)).toContainText(shortMonth);
  await expect(periodHeading(page)).toContainText(year);

  await page.reload();
  await expect(monthBar(page).getByRole("button", { name })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await expect(periodHeading(page)).toContainText(shortMonth);
});

test("choosing a range keeps it across pages, refresh and Back", async ({
  page,
}) => {
  await page.getByRole("button", { name: "Last 3 months" }).click();
  await expect(page).toHaveURL("/overview?range=last-3-months");
  await expect(periodHeading(page)).toHaveText("Last 3 months");
  await expect(
    page.getByText(/, compared with |No earlier data/),
  ).toBeVisible();

  await page.reload();
  await expect(
    page.getByRole("button", { name: "Last 3 months" }),
  ).toHaveAttribute("aria-pressed", "true");

  await mainMenu(page).getByRole("link", { name: "Insights" }).click();
  await expect(page).toHaveURL("/insights?range=last-3-months");

  await page.goBack();
  await expect(page).toHaveURL("/overview?range=last-3-months");
  await page.goBack();
  await expect(page).toHaveURL("/overview");
  await expect(
    page.getByRole("button", { name: "Last 3 months" }),
  ).toHaveAttribute("aria-pressed", "false");
});

test("a malformed period in the URL falls back to the default", async ({
  page,
}) => {
  await page.goto("/overview?month=not-a-month");
  const pressed = monthBar(page).locator('[aria-pressed="true"]');
  await expect(pressed).toHaveCount(1);
  await expect(periodHeading(page)).toBeVisible();
});

test("a period outside the data offers a reset", async ({ page }) => {
  await page.goto("/overview?month=2000-01");
  // Next.js's route announcer is an empty alert too.
  const alert = page
    .getByRole("alert")
    .filter({ hasText: "There's no data for this period" });
  await expect(alert).toBeVisible();

  await alert.getByRole("button", { name: "Show the default period" }).click();
  await expect(page).toHaveURL("/overview");
  await expect(monthBar(page).locator('[aria-pressed="true"]')).toHaveCount(1);
});
