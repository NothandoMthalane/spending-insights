import { expect, test, type Page } from "@playwright/test";
import { signInAsGuest, signInAsScenario, tabKey } from "./helpers";

const SLOW_CONNECTION = /slow connection/i;
const TEXT_SIZE_PAGES = [
  { name: "overview", path: "/overview", heading: /^Spending/ },
  { name: "insights", path: "/insights", heading: /^Biggest rises$/ },
  { name: "transactions", path: "/transactions", heading: /transactions$/ },
];
const MAX_TAB_STOPS = 30;

const runningAnimations = (page: Page) =>
  page.evaluate(
    () =>
      document.getAnimations().filter((item) => item.playState === "running")
        .length,
  );

for (const reducedMotion of ["no-preference", "reduce"] as const) {
  test(`loading placeholders ${reducedMotion === "reduce" ? "stay still" : "pulse"} with motion set to ${reducedMotion}`, async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion });
    await signInAsScenario(page, SLOW_CONNECTION);
    await page.goto("/overview");
    await expect(page.getByText("Loading your balance")).toBeAttached();

    const running = await runningAnimations(page);
    if (reducedMotion === "reduce") expect(running).toBe(0);
    else expect(running).toBeGreaterThan(0);
  });
}

test("nothing keeps animating once the pages have loaded with reduced motion", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await signInAsGuest(page);

  for (const { path } of TEXT_SIZE_PAGES) {
    await page.goto(path);
    await expect(
      page.getByRole("main").getByRole("heading").first(),
    ).toBeVisible();
    await page.waitForLoadState("networkidle");
    expect(await runningAnimations(page)).toBe(0);
  }
});

for (const { name, path, heading } of TEXT_SIZE_PAGES) {
  test(`${name} loses nothing at 200% text size`, async ({ page }) => {
    await signInAsGuest(page);
    await page.goto(path);
    await page.addStyleTag({ content: "html { font-size: 200% !important; }" });

    await expect(
      page.getByRole("main").getByRole("heading", { name: heading }).first(),
    ).toBeVisible();

    await page.waitForLoadState("networkidle");

    const overflow = await page.evaluate(() => {
      const main = document.querySelector("main");
      return {
        page:
          document.documentElement.scrollWidth -
          document.documentElement.clientWidth,
        main: main ? main.scrollWidth - main.clientWidth : 0,
      };
    });
    expect(overflow).toEqual({ page: 0, main: 0 });

    for (const label of ["Overview", "Insights", "Transactions"]) {
      await expect(
        page
          .getByRole("navigation", { name: "Main" })
          .getByRole("link", { name: label })
          .filter({ visible: true }),
      ).toBeInViewport();
    }
  });
}

for (const { name, path } of TEXT_SIZE_PAGES) {
  test(`every tab stop on ${name} shows where the focus is`, async ({
    page,
    browserName,
  }) => {
    await signInAsGuest(page);
    await page.goto(path);
    await expect(
      page.getByRole("main").getByRole("heading").first(),
    ).toBeVisible();
    await page.waitForLoadState("networkidle");

    await page.keyboard.press(tabKey(browserName));
    await expect(
      page.getByRole("link", { name: "Skip to content" }),
    ).toBeFocused();

    for (let stop = 0; stop < MAX_TAB_STOPS; stop++) {
      const focus = await page.evaluate(() => {
        const active = document.activeElement;
        if (!active || active === document.body) return null;
        const style = getComputedStyle(active.closest("label") ?? active);
        const box = active.getBoundingClientRect();
        return {
          outlineWidth: parseFloat(style.outlineWidth),
          outlineStyle: style.outlineStyle,
          visible: box.width > 0 && box.height > 0,
        };
      });
      if (!focus) break;
      expect(focus.visible).toBe(true);
      expect(focus.outlineStyle).not.toBe("none");
      expect(focus.outlineWidth).toBeGreaterThanOrEqual(2);
      await page.keyboard.press(tabKey(browserName));
    }
  });
}
