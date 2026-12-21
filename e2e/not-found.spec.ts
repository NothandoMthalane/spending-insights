import { expect, test } from "@playwright/test";
import { signInAsGuest } from "./helpers";

test("an unknown URL shows Page not found with a way back", async ({
  page,
}) => {
  await signInAsGuest(page);
  await expect(page).toHaveURL("/overview");

  const response = await page.goto("/no-such-page");
  expect(response?.status()).toBe(404);
  await expect(
    page.getByRole("heading", { level: 1, name: "Page not found" }),
  ).toBeVisible();

  await page
    .getByRole("main")
    .getByRole("link", { name: "Go to Overview" })
    .click();
  await expect(page).toHaveURL("/overview");
});
