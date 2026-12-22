import { expect, type Page, test } from "@playwright/test";
import { signInAsGuest } from "./helpers";

// Matches the money helpers' output; \s covers the non-breaking space.
const WITH_CENTS = /^-?R\d{1,3}(\s\d{3})*\.\d{2}$/;
const WHOLE_RANDS = /^-?R\d{1,3}(\s\d{3})*$/;
const DATE = /^\d{1,2} [A-Z][a-z]{2} \d{4}$/;

// Each figure is a <dt> label followed by its <dd> value.
const figure = (page: Page, label: string) =>
  page
    .locator("dt", { hasText: new RegExp(`^${label}$`) })
    .locator("xpath=following-sibling::dd");

const chart = (page: Page) =>
  page.getByRole("img", { name: /^Spending by (day|week|month), / });

const trendHeading = (page: Page) =>
  page.getByRole("heading", { name: /^Spending by (day|week|month)$/ });

test.beforeEach(async ({ page }) => {
  await signInAsGuest(page);
  await expect(page).toHaveURL("/overview");
});

test("shows the balance now and the period's figures", async ({ page }) => {
  await expect(page.getByRole("heading", { name: "Overview" })).toBeVisible();
  await expect(page.getByText("Main Account")).toBeVisible();
  await expect(figure(page, "Available balance now")).toHaveText(WITH_CENTS);
  await expect(figure(page, "Current balance now")).toHaveText(WITH_CENTS);

  for (const label of ["Money in", "Money out", "Average per day"]) {
    await expect(figure(page, label)).toHaveText(WHOLE_RANDS);
  }
  await expect(figure(page, "Payments")).toHaveText(/^\d+$/);
  // The default period is at most a month, so the chart goes day by day.
  await expect(trendHeading(page)).toHaveText("Spending by day");
  await expect(chart(page)).toBeVisible();
});

test("shows the chart's points as a table", async ({ page }) => {
  await expect(chart(page)).toBeVisible();
  await page.getByRole("button", { name: "View as table" }).click();

  const table = page.getByRole("table", { name: "Spending by day" });
  await expect(table).toBeVisible();
  await expect(chart(page)).toHaveCount(0);
  const rows = table.getByRole("row");
  // A header row plus at least a week of days.
  expect(await rows.count()).toBeGreaterThan(7);
  const first = rows.nth(1);
  await expect(first.getByRole("rowheader")).toHaveText(DATE);
  await expect(first.getByRole("cell")).toHaveText(WHOLE_RANDS);

  await page.getByRole("button", { name: "View as chart" }).click();
  await expect(chart(page)).toBeVisible();
  await expect(table).toHaveCount(0);
});

test("changing the period updates the URL, figures and chart", async ({
  page,
}) => {
  await expect(trendHeading(page)).toHaveText("Spending by day");

  await page.getByRole("button", { name: "Last 3 months" }).click();
  await expect(page).toHaveURL("/overview?range=last-3-months");
  await expect(trendHeading(page)).toHaveText("Spending by week");
  await expect(figure(page, "Money out")).toHaveText(WHOLE_RANDS);

  await page.getByRole("button", { name: "Last 12 months" }).click();
  await expect(page).toHaveURL("/overview?range=last-12-months");
  await expect(trendHeading(page)).toHaveText("Spending by month");
  await page.getByRole("button", { name: "View as table" }).click();
  // Twelve months plus the header row.
  await expect(
    page.getByRole("table", { name: "Spending by month" }).getByRole("row"),
  ).toHaveCount(13);

  // The month bar's second-newest button is last month, a whole month.
  await page
    .getByRole("group", { name: "Choose a month" })
    .getByRole("button")
    .nth(10)
    .click();
  await expect(page).toHaveURL(/\/overview\?month=\d{4}-\d{2}$/);
  await expect(trendHeading(page)).toHaveText("Spending by day");
  await expect(
    page.getByRole("table", { name: "Spending by day" }),
  ).toBeVisible();
  await expect(figure(page, "Payments")).toHaveText(/^\d+$/);
});
