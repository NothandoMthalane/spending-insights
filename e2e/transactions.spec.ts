import { expect, type Page, test } from "@playwright/test";
import { signInAsGuest } from "./helpers";

const SIGN_IN_TO_TRANSACTIONS = "/sign-in?returnTo=%2Ftransactions";
const AMOUNT = /[+-]?R\d{1,3}(?:\s\d{3})*\.\d{2}/g;

const card = (page: Page) => page.getByRole("region", { name: "Transactions" });

const rows = (page: Page) =>
  card(page).locator('a[href^="/transactions/"]').filter({ visible: true });

const count = (page: Page) => card(page).getByRole("heading", { level: 2 });

const total = (page: Page, label: string) =>
  card(page)
    .locator("dt", { hasText: new RegExp(`^${label}$`) })
    .locator("xpath=following-sibling::dd");

const tab = (page: Page, label: string) =>
  page
    .getByRole("navigation", { name: "Transaction type" })
    .getByRole("link", { name: label });

const pager = (page: Page) =>
  page.getByRole("navigation", { name: "Transaction pages" });

const rowLinks = async (page: Page) =>
  rows(page).evaluateAll((links) =>
    links.map((link) => link.getAttribute("href")?.split("?")[0]),
  );

const visibleAmounts = async (page: Page) => {
  const text = await card(page).innerText();
  return (text.match(AMOUNT) ?? []).map((amount) =>
    Number(amount.replace(/\D/g, "")),
  );
};

test.beforeEach(async ({ page }) => {
  await signInAsGuest(page, SIGN_IN_TO_TRANSACTIONS);
  await expect(page).toHaveURL("/transactions");
  await expect(count(page)).toHaveText("35 transactions");
});

test("shows the first page with the count and totals for every match", async ({
  page,
}) => {
  await expect(rows(page)).toHaveCount(25);
  await expect(total(page, "Money in")).toHaveText(/^R\d/);
  await expect(total(page, "Money out")).toHaveText(/^R\d/);
});

test("searching waits for a pause in typing, then filters by merchant", async ({
  page,
}) => {
  await page
    .getByRole("searchbox", { name: "Search merchants" })
    .pressSequentially("Fresh Basket");

  await expect(page).toHaveURL(/\/transactions\?q=Fresh\+Basket$/);
  await expect(count(page)).toHaveText(/^\d+ transactions?$/);
  await expect(count(page)).not.toHaveText("35 transactions");
  const names = await rows(page).allInnerTexts();
  expect(names.length).toBeGreaterThan(0);
  for (const name of names) expect(name).toContain("Fresh Basket");
});

test("the tabs show their own totals", async ({ page }) => {
  await expect(tab(page, "All")).toHaveAttribute("aria-current", "page");

  await tab(page, "Money in").click();
  await expect(page).toHaveURL("/transactions?type=in");
  await expect(tab(page, "Money in")).toHaveAttribute("aria-current", "page");
  await expect(count(page)).toHaveText("1 transaction");
  await expect(total(page, "Money in")).toHaveText(/^R\d/);
  await expect(total(page, "Money out")).toHaveCount(0);
  await expect(rows(page)).toHaveCount(1);
  await expect(card(page)).toContainText("+R65 000.00");

  await tab(page, "Money out").click();
  await expect(page).toHaveURL("/transactions?type=out");
  await expect(count(page)).toHaveText("34 transactions");
  await expect(total(page, "Money out")).toHaveText(/^R\d/);
  await expect(total(page, "Money in")).toHaveCount(0);

  await tab(page, "All").click();
  await expect(page).toHaveURL("/transactions");
  await expect(count(page)).toHaveText("35 transactions");
  await expect(total(page, "Money in")).toBeVisible();
  await expect(total(page, "Money out")).toBeVisible();
});

test("filtering by category narrows the list and the count", async ({
  page,
}) => {
  await page.getByLabel("Category").selectOption({ label: "Groceries" });

  await expect(page).toHaveURL(/\/transactions\?category=groceries$/);
  await expect(count(page)).not.toHaveText("35 transactions");
  await expect(count(page)).toHaveText(/^\d+ transactions?$/);
  const text = await card(page).innerText();
  expect(text).toContain("Groceries");
  expect(text).not.toContain("Eating out");
  expect(text).not.toContain("Household");

  await page.getByLabel("Category").selectOption({ label: "All categories" });
  await expect(page).toHaveURL("/transactions");
  await expect(count(page)).toHaveText("35 transactions");
});

test("sorting by amount puts the biggest amounts first", async ({ page }) => {
  await page.getByLabel("Sort by").selectOption({ label: "Highest amount" });
  await expect(page).toHaveURL("/transactions?sort=amount-desc");
  await expect(card(page)).toContainText("+R65 000.00");

  const highest = await visibleAmounts(page);
  expect(highest).toHaveLength(25);
  expect(highest).toEqual([...highest].sort((a, b) => b - a));

  await page.getByLabel("Sort by").selectOption({ label: "Lowest amount" });
  await expect(page).toHaveURL("/transactions?sort=amount-asc");
  await expect(card(page)).not.toContainText("+R65 000.00");

  const lowest = await visibleAmounts(page);
  expect(lowest).toHaveLength(25);
  expect(lowest).toEqual([...lowest].sort((a, b) => a - b));
});

test("paging never repeats or skips a transaction", async ({ page }) => {
  await expect(
    pager(page).getByRole("button", { name: "Previous" }),
  ).toBeDisabled();
  const first = await rowLinks(page);
  expect(first).toHaveLength(25);

  await pager(page).getByRole("link", { name: "Next" }).click();
  await expect(page).toHaveURL(/\/transactions\?after=[^&]+$/);
  await expect(rows(page)).toHaveCount(10);
  await expect(
    pager(page).getByRole("button", { name: "Next" }),
  ).toBeDisabled();
  const second = await rowLinks(page);

  expect(second.filter((href) => first.includes(href))).toEqual([]);
  expect(new Set([...first, ...second]).size).toBe(35);
  await expect(count(page)).toHaveText("35 transactions");

  await pager(page).getByRole("link", { name: "Previous" }).click();
  await expect(rows(page)).toHaveCount(25);
  expect(await rowLinks(page)).toEqual(first);
});

test("the address reproduces the same page after a reload", async ({
  page,
}) => {
  await page.getByLabel("Sort by").selectOption({ label: "Highest amount" });
  await expect(page).toHaveURL("/transactions?sort=amount-desc");
  await expect(card(page)).toContainText("+R65 000.00");
  await pager(page).getByRole("link", { name: "Next" }).click();
  await expect(page).toHaveURL(/\/transactions\?sort=amount-desc&after=[^&]+$/);
  await expect(rows(page)).toHaveCount(10);
  const before = await rowLinks(page);
  const url = page.url();

  await page.reload();

  await expect(page).toHaveURL(url);
  await expect(rows(page)).toHaveCount(10);
  expect(await rowLinks(page)).toEqual(before);
  await expect(page.getByLabel("Sort by")).toHaveValue(
    "/transactions?sort=amount-desc",
  );
});

test("changing a filter returns to the first page", async ({ page }) => {
  await pager(page).getByRole("link", { name: "Next" }).click();
  await expect(page).toHaveURL(/after=/);
  await expect(rows(page)).toHaveCount(10);

  await tab(page, "Money out").click();

  await expect(page).toHaveURL("/transactions?type=out");
  await expect(rows(page)).toHaveCount(25);

  await pager(page).getByRole("link", { name: "Next" }).click();
  await expect(page).toHaveURL(/type=out&after=/);
  await expect(rows(page)).toHaveCount(9);

  await page.getByLabel("Sort by").selectOption({ label: "Oldest first" });
  await expect(page).toHaveURL("/transactions?type=out&sort=date-asc");
  await expect(rows(page)).toHaveCount(25);
});

test("a search with no matches explains why and can be cleared", async ({
  page,
}) => {
  await page
    .getByRole("searchbox", { name: "Search merchants" })
    .fill("zzzz no such merchant");

  await expect(page).toHaveURL(/\/transactions\?q=zzzz\+no\+such\+merchant$/);
  await expect(page.getByText("No transactions match")).toBeVisible();
  await expect(rows(page)).toHaveCount(0);

  await page.getByRole("link", { name: "Clear filters" }).click();

  await expect(page).toHaveURL("/transactions");
  await expect(count(page)).toHaveText("35 transactions");
  await expect(rows(page)).toHaveCount(25);
  await expect(page.getByRole("searchbox")).toHaveValue("");
});

test("shows Pending and Declined badges for an overdrawn customer", async ({
  page,
}) => {
  await page.context().clearCookies();
  await page.goto("/sign-in?returnTo=%2Ftransactions");
  await page.getByRole("button", { name: /overdrawn/i }).click();
  await expect(page).toHaveURL("/transactions");

  const pending = card(page)
    .getByText("Pending", { exact: true })
    .filter({ visible: true });
  const declined = card(page)
    .getByText("Declined", { exact: true })
    .filter({ visible: true });
  await expect(pending).toHaveCount(2);
  await expect(declined).toHaveCount(2);
  await expect(
    card(page).getByText("Insufficient funds").filter({ visible: true }),
  ).toHaveCount(2);
});
