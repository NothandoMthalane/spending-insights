import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { signInAsGuest, signInAsScenario } from "./helpers";

const WCAG_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];
const COLOR_SCHEMES = ["light", "dark"] as const;

type AuditedPage = {
  name: string;
  path: string;
  signedIn: boolean;
  scenario?: RegExp;
  ready?: (page: Page) => Promise<void>;
};

const overviewChart = (page: Page) =>
  page.getByRole("img", { name: /^Spending by (day|week|month), / });

const PAGES: AuditedPage[] = [
  { name: "sign-in", path: "/sign-in", signedIn: false },
  {
    name: "overview",
    path: "/overview",
    signedIn: true,
    ready: async (page) => {
      await expect(overviewChart(page)).toBeVisible();
      await expect(page.getByText("Main Account")).toBeVisible();
    },
  },
  {
    name: "overview table view",
    path: "/overview",
    signedIn: true,
    ready: async (page) => {
      await expect(overviewChart(page)).toBeVisible();
      await page.getByRole("button", { name: "View as table" }).click();
      await expect(page.getByRole("table")).toBeVisible();
    },
  },
  {
    name: "insights",
    path: "/insights",
    signedIn: true,
    ready: async (page) => {
      await expect(
        page.getByRole("heading", { name: "Biggest rises" }),
      ).toBeVisible();
      await expect(
        page.getByRole("button", { name: "View as table" }),
      ).toBeVisible();
    },
  },
  {
    name: "insights table view",
    path: "/insights",
    signedIn: true,
    ready: async (page) => {
      await page.getByRole("button", { name: "View as table" }).click();
      await expect(
        page.getByRole("table", { name: "Spending by category" }),
      ).toBeVisible();
    },
  },
  {
    name: "transactions",
    path: "/transactions",
    signedIn: true,
    ready: async (page) => {
      await expect(
        page
          .getByRole("region", { name: "Transactions" })
          .getByRole("heading", { level: 2 }),
      ).toHaveText("35 transactions");
      await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    },
  },
  {
    name: "transactions with no matches",
    path: "/transactions?q=zzzz",
    signedIn: true,
    ready: async (page) => {
      await expect(page.getByText("No transactions match")).toBeVisible();
    },
  },
  {
    name: "transaction details",
    path: "/transactions",
    signedIn: true,
    ready: async (page) => {
      await page
        .locator('a[href^="/transactions/"]')
        .filter({ visible: true })
        .first()
        .click();
      await expect(
        page
          .getByRole("region", { name: "Transaction details" })
          .getByRole("heading", { level: 1 }),
      ).toBeVisible();
    },
  },
  { name: "not found", path: "/no-such-page", signedIn: true },
  {
    name: "new customer overview",
    path: "/overview",
    signedIn: true,
    scenario: /new customer/i,
    ready: async (page) => {
      await expect(page.getByText("No spending in this period")).toBeVisible();
    },
  },
  {
    name: "new customer insights",
    path: "/insights",
    signedIn: true,
    scenario: /new customer/i,
    ready: async (page) => {
      await expect(page.getByText("No payments in this period")).toBeVisible();
    },
  },
  {
    name: "new customer transactions",
    path: "/transactions",
    signedIn: true,
    scenario: /new customer/i,
    ready: async (page) => {
      await expect(page.getByText("No transactions found")).toBeVisible();
    },
  },
  {
    name: "service problem overview",
    path: "/overview",
    signedIn: true,
    scenario: /service problem/i,
    ready: async (page) => {
      await expect(
        page.getByText("We couldn't compare with the last period"),
      ).toBeVisible();
      await expect(overviewChart(page)).toBeVisible();
    },
  },
  {
    name: "service problem insights",
    path: "/insights",
    signedIn: true,
    scenario: /service problem/i,
    ready: async (page) => {
      await expect(
        page.getByText("We couldn't compare with the last period"),
      ).toBeVisible();
    },
  },
  {
    name: "overdrawn overview",
    path: "/overview",
    signedIn: true,
    scenario: /overdrawn/i,
    ready: async (page) => {
      await expect(page.getByText("-R3 850.00").first()).toBeVisible();
    },
  },
  {
    name: "overdrawn transactions",
    path: "/transactions",
    signedIn: true,
    scenario: /overdrawn/i,
    ready: async (page) => {
      await expect(
        page.getByText("Declined").filter({ visible: true }).first(),
      ).toBeVisible();
    },
  },
];

async function expectAccessible(page: Page) {
  const { violations } = await new AxeBuilder({ page })
    .withTags(WCAG_TAGS)
    .analyze();
  expect(violations).toEqual([]);
}

async function expectNoHorizontalScroll(page: Page) {
  const overflow = await page.evaluate(
    () =>
      document.documentElement.scrollWidth -
      document.documentElement.clientWidth,
  );
  expect(overflow).toBe(0);
}

for (const { name, path, signedIn, scenario, ready } of PAGES) {
  test(`${name} passes axe in light and dark and fits the screen`, async ({
    page,
  }) => {
    if (scenario) await signInAsScenario(page, scenario);
    else if (signedIn) await signInAsGuest(page);

    for (const colorScheme of COLOR_SCHEMES) {
      await test.step(colorScheme, async () => {
        await page.emulateMedia({ colorScheme });
        await page.goto(path);
        await expect(page.locator("html")).toHaveAttribute(
          "data-theme",
          colorScheme,
        );
        await ready?.(page);
        await expectAccessible(page);
        await expectNoHorizontalScroll(page);
      });
    }
  });
}
