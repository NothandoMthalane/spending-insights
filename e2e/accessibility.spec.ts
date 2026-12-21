import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { signInAsGuest } from "./helpers";

// The project targets WCAG 2.2 AA, which includes every earlier A and AA rule.
const WCAG_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];
const COLOR_SCHEMES = ["light", "dark"] as const;

const PAGES = [
  { name: "sign-in", path: "/sign-in", signedIn: false },
  { name: "overview", path: "/overview", signedIn: true },
  { name: "not found", path: "/no-such-page", signedIn: true },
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

for (const { name, path, signedIn } of PAGES) {
  test(`${name} passes axe in light and dark and fits the screen`, async ({
    page,
  }) => {
    if (signedIn) await signInAsGuest(page);

    // The theme follows the device by default, so emulating it covers both.
    for (const colorScheme of COLOR_SCHEMES) {
      await test.step(colorScheme, async () => {
        await page.emulateMedia({ colorScheme });
        await page.goto(path);
        await expect(page.locator("html")).toHaveAttribute(
          "data-theme",
          colorScheme,
        );
        await expectAccessible(page);
        await expectNoHorizontalScroll(page);
      });
    }
  });
}
