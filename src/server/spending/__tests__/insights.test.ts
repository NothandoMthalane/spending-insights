import { describe, expect, it } from "vitest";
import { getSpendingInsights } from "../insights";
import type { ResolvedPeriod } from "../periods";
import { buildTransaction, createFakeSource } from "./fake-source";

const CUSTOMER = "cus_1";

const NOVEMBER_VS_OCTOBER: ResolvedPeriod = {
  month: "2026-11",
  range: { from: "2026-11-01", to: "2026-11-30" },
  comparisonRange: { from: "2026-10-01", to: "2026-10-31" },
};

const NOVEMBER_ONLY: ResolvedPeriod = {
  ...NOVEMBER_VS_OCTOBER,
  comparisonRange: null,
};

const GROCERIES = { id: "groceries", name: "Groceries", kind: "SPENDING" };
const EATING_OUT = { id: "eating-out", name: "Eating out", kind: "SPENDING" };
const TRANSPORT = { id: "transport", name: "Transport", kind: "SPENDING" };
const HOUSEHOLD = { id: "household", name: "Household", kind: "SPENDING" };

const spend = (date: string, amountCents: number, categoryId: string) =>
  buildTransaction(date, amountCents, { categoryId });

describe("categories", () => {
  it("totals each category's spending, largest first", async () => {
    const { source } = createFakeSource([
      spend("2026-11-02", 1_000, "transport"),
      spend("2026-11-03", 2_000, "groceries"),
      spend("2026-11-04", 4_000, "groceries"),
      spend("2026-11-05", 3_000, "eating-out"),
      buildTransaction("2026-11-06", 9_000, { status: "DECLINED" }),
      buildTransaction("2026-11-07", 50_000, {
        direction: "CREDIT",
        categoryId: "income",
      }),
    ]);

    const insights = await getSpendingInsights(source, CUSTOMER, NOVEMBER_ONLY);

    expect(insights.categories).toEqual([
      {
        category: GROCERIES,
        spentCents: 6_000,
        sharePercent: 60,
        paymentCount: 2,
      },
      {
        category: EATING_OUT,
        spentCents: 3_000,
        sharePercent: 30,
        paymentCount: 1,
      },
      {
        category: TRANSPORT,
        spentCents: 1_000,
        sharePercent: 10,
        paymentCount: 1,
      },
    ]);
  });

  it("is empty when nothing was spent", async () => {
    const { source } = createFakeSource([]);

    const insights = await getSpendingInsights(source, CUSTOMER, NOVEMBER_ONLY);

    expect(insights.categories).toEqual([]);
    expect(await insights.changes()).toEqual({
      main: null,
      biggestRises: null,
      biggestFalls: null,
    });
  });
});

describe("main insight", () => {
  it("gives the change and the category that rose most", async () => {
    const { source } = createFakeSource([
      spend("2026-10-02", 10_000, "groceries"),
      spend("2026-10-03", 5_000, "eating-out"),
      spend("2026-11-02", 16_000, "groceries"),
      spend("2026-11-03", 4_000, "eating-out"),
    ]);

    const insights = await getSpendingInsights(
      source,
      CUSTOMER,
      NOVEMBER_VS_OCTOBER,
    );

    expect((await insights.changes()).main).toEqual({
      direction: "UP",
      changeCents: 5_000,
      category: GROCERIES,
      categoryChangeCents: 6_000,
      isMainCause: true,
    });
  });

  it("gives the category that fell most when spending fell", async () => {
    const { source } = createFakeSource([
      spend("2026-10-02", 10_000, "groceries"),
      spend("2026-10-03", 5_000, "eating-out"),
      spend("2026-11-02", 9_000, "groceries"),
      spend("2026-11-03", 1_000, "eating-out"),
    ]);

    const insights = await getSpendingInsights(
      source,
      CUSTOMER,
      NOVEMBER_VS_OCTOBER,
    );

    expect((await insights.changes()).main).toEqual({
      direction: "DOWN",
      changeCents: -5_000,
      category: EATING_OUT,
      categoryChangeCents: -4_000,
      isMainCause: true,
    });
  });

  it.each([
    ["exactly half", 2_000, true],
    ["less than half", 1_999, false],
  ])(
    "is the main cause only when the category is at least half the change: %s",
    async (_label, groceriesRise, isMainCause) => {
      const { source } = createFakeSource([
        spend("2026-10-02", 10_000, "groceries"),
        spend("2026-10-03", 10_000, "eating-out"),
        spend("2026-10-04", 10_000, "transport"),
        spend("2026-11-02", 10_000 + groceriesRise, "groceries"),
        spend("2026-11-03", 10_000 + 1_000, "eating-out"),
        spend(
          "2026-11-04",
          10_000 + 4_000 - groceriesRise - 1_000,
          "transport",
        ),
      ]);

      const insights = await getSpendingInsights(
        source,
        CUSTOMER,
        NOVEMBER_VS_OCTOBER,
      );

      const { main } = await insights.changes();
      expect(main?.changeCents).toBe(4_000);
      expect(main?.category).toEqual(GROCERIES);
      expect(main?.isMainCause).toBe(isMainCause);
    },
  );

  it.each([
    ["a rise under 3%", 10_299, "SAME"],
    ["a fall under 3%", 9_701, "SAME"],
    ["a rise of 3%", 10_300, "UP"],
    ["a fall of 3%", 9_700, "DOWN"],
  ])("reads %s as %s", async (_label, spentCents, direction) => {
    const { source } = createFakeSource([
      spend("2026-10-02", 10_000, "groceries"),
      spend("2026-11-02", spentCents, "groceries"),
    ]);

    const insights = await getSpendingInsights(
      source,
      CUSTOMER,
      NOVEMBER_VS_OCTOBER,
    );

    expect((await insights.changes()).main?.direction).toBe(direction);
  });

  it("names no category when spending stayed about the same", async () => {
    const { source } = createFakeSource([
      spend("2026-10-02", 10_000, "groceries"),
      spend("2026-11-02", 10_100, "groceries"),
    ]);

    const insights = await getSpendingInsights(
      source,
      CUSTOMER,
      NOVEMBER_VS_OCTOBER,
    );

    expect((await insights.changes()).main).toEqual({
      direction: "SAME",
      changeCents: 100,
      category: null,
      categoryChangeCents: null,
      isMainCause: false,
    });
  });

  it("is a rise when nothing was spent before", async () => {
    const { source } = createFakeSource([
      spend("2026-11-02", 1_000, "transport"),
    ]);

    const insights = await getSpendingInsights(
      source,
      CUSTOMER,
      NOVEMBER_VS_OCTOBER,
    );

    expect((await insights.changes()).main).toMatchObject({
      direction: "UP",
      changeCents: 1_000,
      category: TRANSPORT,
    });
  });

  it("names the largest category when there is no earlier data", async () => {
    const { source, requests } = createFakeSource([
      spend("2026-11-02", 1_000, "transport"),
      spend("2026-11-03", 3_000, "household"),
    ]);

    const insights = await getSpendingInsights(source, CUSTOMER, NOVEMBER_ONLY);

    expect(await insights.changes()).toEqual({
      main: {
        direction: null,
        changeCents: null,
        category: HOUSEHOLD,
        categoryChangeCents: null,
        isMainCause: false,
      },
      biggestRises: null,
      biggestFalls: null,
    });
    expect(requests).toEqual([{ from: "2026-11-01", to: "2026-11-30" }]);
  });
});

describe("biggest rises and falls", () => {
  it("lists up to three of each, biggest first", async () => {
    const { source } = createFakeSource([
      spend("2026-10-02", 10_000, "groceries"),
      spend("2026-10-03", 1_000, "eating-out"),
      spend("2026-10-04", 5_000, "transport"),
      spend("2026-11-02", 12_000, "groceries"),
      spend("2026-11-03", 4_000, "eating-out"),
      spend("2026-11-04", 6_000, "household"),
    ]);

    const insights = await getSpendingInsights(
      source,
      CUSTOMER,
      NOVEMBER_VS_OCTOBER,
    );

    const { biggestRises, biggestFalls } = await insights.changes();
    expect(biggestRises).toEqual([
      {
        category: HOUSEHOLD,
        spentCents: 6_000,
        previousSpentCents: 0,
        changeCents: 6_000,
        changePercent: null,
      },
      {
        category: EATING_OUT,
        spentCents: 4_000,
        previousSpentCents: 1_000,
        changeCents: 3_000,
        changePercent: 300,
      },
      {
        category: GROCERIES,
        spentCents: 12_000,
        previousSpentCents: 10_000,
        changeCents: 2_000,
        changePercent: 20,
      },
    ]);
    expect(biggestFalls).toEqual([
      {
        category: TRANSPORT,
        spentCents: 0,
        previousSpentCents: 5_000,
        changeCents: -5_000,
        changePercent: -100,
      },
    ]);
  });

  it("keeps only the three biggest", async () => {
    const { source } = createFakeSource([
      spend("2026-11-02", 1_000, "groceries"),
      spend("2026-11-03", 4_000, "eating-out"),
      spend("2026-11-04", 3_000, "transport"),
      spend("2026-11-05", 2_000, "household"),
    ]);

    const insights = await getSpendingInsights(
      source,
      CUSTOMER,
      NOVEMBER_VS_OCTOBER,
    );

    const { biggestRises, biggestFalls } = await insights.changes();
    expect(biggestRises?.map((change) => change.category.id)).toEqual([
      "eating-out",
      "transport",
      "household",
    ]);
    expect(biggestFalls).toEqual([]);
  });
});

describe("reading the comparison", () => {
  it("happens only when asked, and only once", async () => {
    const { source, requests } = createFakeSource([]);

    const insights = await getSpendingInsights(
      source,
      CUSTOMER,
      NOVEMBER_VS_OCTOBER,
    );
    expect(requests).toEqual([{ from: "2026-11-01", to: "2026-11-30" }]);

    await Promise.all([insights.changes(), insights.changes()]);
    expect(requests).toEqual([
      { from: "2026-11-01", to: "2026-11-30" },
      { from: "2026-10-01", to: "2026-10-31" },
    ]);
  });
});
