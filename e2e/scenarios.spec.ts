import { expect, type Page, test } from "@playwright/test";
import { signInAsScenario } from "./helpers";

const NEW_CUSTOMER = /new customer/i;
const SLOW_CONNECTION = /slow connection/i;
const SERVICE_PROBLEM = /service problem/i;
const OVERDRAWN = /overdrawn/i;

const figure = (page: Page, label: string) =>
  page
    .locator("dt", { hasText: new RegExp(`^${label}$`) })
    .locator("xpath=following-sibling::dd");

const chart = (page: Page) =>
  page.getByRole("img", { name: /^Spending by (day|week|month), / });

test("a new customer sees empty states on every page", async ({ page }) => {
  await signInAsScenario(page, NEW_CUSTOMER);
  await expect(page).toHaveURL("/overview");

  await expect(page.getByText("No spending in this period")).toBeVisible();
  await expect(
    page.getByText("No money in or out in this period"),
  ).toBeVisible();
  await expect(page.getByText("No payments in this period")).toBeVisible();
  await expect(figure(page, "Available balance now")).toHaveText("R0.00");

  await page.goto("/insights");
  await expect(page.getByText("No payments in this period")).toBeVisible();
  await expect(page.getByText("Nothing to compare with")).toBeVisible();

  await page.goto("/transactions");
  await expect(page.getByText("No transactions found")).toBeVisible();
});

test("a slow connection shows loading states before the data arrives", async ({
  page,
}) => {
  await signInAsScenario(
    page,
    SLOW_CONNECTION,
    "/sign-in?returnTo=%2Ftransactions",
  );
  await page.goto("/overview");

  await expect(page.getByText("Loading your balance")).toBeAttached();
  await expect(page.getByText("Loading your figures")).toBeAttached();
  await expect(page.getByText("Loading your spending trend")).toBeAttached();
  await expect(figure(page, "Available balance now")).toHaveText(/^R/, {
    timeout: 15_000,
  });
  await expect(chart(page)).toBeVisible({ timeout: 15_000 });
  await expect(page.getByText("Loading your balance")).toHaveCount(0);

  await page.goto("/transactions");
  await expect(page.getByText("Loading your transactions")).toBeAttached();
  await expect(
    page
      .getByRole("region", { name: "Transactions" })
      .getByRole("heading", { level: 2 }),
  ).toHaveText(/^\d+ transactions?$/, { timeout: 15_000 });
});

test("a service problem fails the comparisons but not the rest", async ({
  page,
}) => {
  await signInAsScenario(page, SERVICE_PROBLEM);
  await expect(page).toHaveURL("/overview");

  const insight = page.getByRole("region", { name: "Main insight" });
  await expect(
    insight.getByText("We couldn't compare with the last period"),
  ).toBeVisible();
  await expect(figure(page, "Available balance now")).toHaveText(/^R/);
  await expect(chart(page)).toBeVisible();

  await insight.getByRole("button", { name: "Try again" }).click();
  await expect(
    insight.getByText("We couldn't compare with the last period"),
  ).toBeVisible();
  await expect(figure(page, "Available balance now")).toHaveText(/^R/);

  await page.goto("/insights");
  await expect(
    page.getByText("We couldn't compare with the last period"),
  ).toBeVisible();
  await page.getByRole("button", { name: "Try again" }).first().click();
  await expect(
    page.getByText("We couldn't compare with the last period"),
  ).toBeVisible();
  await expect(
    page
      .getByRole("region", { name: "Spending by category" })
      .getByRole("link")
      .first(),
  ).toBeVisible();

  await page.goto("/transactions");
  await expect(
    page
      .getByRole("region", { name: "Transactions" })
      .getByRole("heading", { level: 2 }),
  ).toHaveText(/^\d+ transactions?$/);
});

test("an overdrawn customer sees a negative balance", async ({ page }) => {
  await signInAsScenario(page, OVERDRAWN);
  await expect(page).toHaveURL("/overview");

  await expect(figure(page, "Current balance now")).toHaveText(/^-R/);
  await expect(figure(page, "Current balance now")).toHaveText("-R3 850.00");
});
