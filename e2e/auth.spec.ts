import { expect, test } from "@playwright/test";
import { signInAsGuest } from "./helpers";

test.describe("sign in", () => {
  test("a guest signs in and lands on Overview", async ({ page }) => {
    await signInAsGuest(page);

    await expect(page).toHaveURL("/overview");
    await expect(
      page.getByRole("heading", { level: 1, name: "Overview" }),
    ).toBeVisible();
  });

  test("a demo scenario signs in too", async ({ page }) => {
    await page.goto("/sign-in");
    await page
      .getByRole("region", { name: "Try another scenario" })
      .getByRole("button")
      .first()
      .click();

    await expect(page).toHaveURL("/overview");
  });

  test("signing in returns to the page first opened", async ({ page }) => {
    await page.goto("/transactions");
    await expect(page).toHaveURL("/sign-in?returnTo=%2Ftransactions");

    await page.getByRole("button", { name: "Continue as guest" }).click();

    await expect(page).toHaveURL("/transactions");
  });
});

test("signing out ends the session", async ({ page }) => {
  await signInAsGuest(page);
  await expect(page).toHaveURL("/overview");

  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page).toHaveURL("/sign-in");

  await page.goto("/overview");
  await expect(page).toHaveURL("/sign-in?returnTo=%2Foverview");
});
