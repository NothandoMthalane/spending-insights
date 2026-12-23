import { describe, expect, it } from "vitest";
import { getTransactionList } from "../transaction-list";
import { buildTransaction, createFakeSource } from "./fake-source";

const CUSTOMER = "cus_1";
const DECEMBER = { from: "2026-12-01", to: "2026-12-31" };

const list = (
  transactions: ReturnType<typeof buildTransaction>[],
  options: Partial<Parameters<typeof getTransactionList>[2]> = {},
) =>
  getTransactionList(createFakeSource(transactions).source, CUSTOMER, {
    range: DECEMBER,
    ...options,
  });

const idsOf = (page: { items: { id: string }[] }) =>
  page.items.map((item) => item.id);

describe("order", () => {
  it("lists the newest first by default", async () => {
    const old = buildTransaction("2026-12-02", 100);
    const recent = buildTransaction("2026-12-09", 100);

    expect(idsOf(await list([old, recent]))).toEqual([recent.id, old.id]);
  });

  it("sorts by amount in either direction, breaking ties on ID", async () => {
    const small = buildTransaction("2026-12-02", 100);
    const firstBig = buildTransaction("2026-12-03", 900);
    const secondBig = buildTransaction("2026-12-04", 900);
    const transactions = [firstBig, small, secondBig];

    const descending = await list(transactions, {
      sort: { field: "AMOUNT", direction: "DESC" },
    });
    const ascending = await list(transactions, {
      sort: { field: "AMOUNT", direction: "ASC" },
    });

    expect(idsOf(descending)).toEqual([secondBig.id, firstBig.id, small.id]);
    expect(idsOf(ascending)).toEqual([small.id, firstBig.id, secondBig.id]);
  });

  it("sorts by date oldest first", async () => {
    const old = buildTransaction("2026-12-02", 100);
    const recent = buildTransaction("2026-12-09", 100);

    const page = await list([recent, old], {
      sort: { field: "DATE", direction: "ASC" },
    });

    expect(idsOf(page)).toEqual([old.id, recent.id]);
  });
});

describe("filters", () => {
  const coffee = buildTransaction("2026-12-02", 100, {
    merchant: "Truth Coffee",
    categoryId: "eating-out",
  });
  const store = buildTransaction("2026-12-03", 200, {
    merchant: "Checkers",
  });
  const salary = buildTransaction("2026-12-04", 300, {
    merchant: "Employer",
    direction: "CREDIT",
    categoryId: "income",
  });
  const transactions = [coffee, store, salary];

  it("searches merchants without regard to case", async () => {
    const page = await list(transactions, { filter: { search: "  TRUTH " } });

    expect(idsOf(page)).toEqual([coffee.id]);
  });

  it("treats an empty search as no search", async () => {
    expect(await list(transactions, { filter: { search: "" } })).toMatchObject({
      totalCount: 3,
    });
  });

  it("filters by category and by direction", async () => {
    expect(
      idsOf(await list(transactions, { filter: { categoryId: "eating-out" } })),
    ).toEqual([coffee.id]);
    expect(
      idsOf(await list(transactions, { filter: { direction: "CREDIT" } })),
    ).toEqual([salary.id]);
  });

  it("combines filters", async () => {
    const page = await list(transactions, {
      filter: { search: "c", direction: "DEBIT", categoryId: "groceries" },
    });

    expect(idsOf(page)).toEqual([store.id]);
  });

  it("leaves out transactions outside the range", async () => {
    const outside = buildTransaction("2026-11-30", 100);

    expect(idsOf(await list([...transactions, outside]))).not.toContain(
      outside.id,
    );
  });
});

describe("totals", () => {
  const transactions = [
    buildTransaction("2026-12-02", 1_000),
    buildTransaction("2026-12-03", 2_000, {
      status: "PENDING",
      postedOn: null,
    }),
    buildTransaction("2026-12-04", 9_999, { status: "DECLINED" }),
    buildTransaction("2026-12-05", 5_000, { direction: "CREDIT" }),
    buildTransaction("2026-12-06", 7_777, {
      direction: "CREDIT",
      status: "DECLINED",
    }),
  ];

  it("covers every match, not just the page", async () => {
    const page = await list(transactions, { page: { first: 1 } });

    expect(page.items).toHaveLength(1);
    expect(page).toMatchObject({
      totalCount: 5,
      totalSpentCents: 3_000,
      totalIncomeCents: 5_000,
    });
  });

  it("lists declined transactions but never adds them up", async () => {
    const page = await list(transactions);

    expect(page.items.map((item) => item.status)).toContain("DECLINED");
    expect(page.totalSpentCents).toBe(3_000);
    expect(page.totalIncomeCents).toBe(5_000);
  });

  it("follows the filters", async () => {
    const page = await list(transactions, { filter: { direction: "DEBIT" } });

    expect(page).toMatchObject({
      totalCount: 3,
      totalSpentCents: 3_000,
      totalIncomeCents: 0,
    });
  });

  it("is zero when nothing matches", async () => {
    expect(await list([])).toMatchObject({
      items: [],
      totalCount: 0,
      totalSpentCents: 0,
      totalIncomeCents: 0,
      hasNextPage: false,
      hasPreviousPage: false,
      startCursor: null,
      endCursor: null,
    });
  });
});

describe("paging", () => {
  const equalAmounts = Array.from({ length: 7 }, () =>
    buildTransaction("2026-12-02", 500),
  );
  const byAmount = { field: "AMOUNT", direction: "DESC" } as const;

  it("walks forward without repeating or skipping, across equal amounts", async () => {
    const seen: string[] = [];
    let after: string | undefined;

    for (let guard = 0; guard < 10; guard += 1) {
      const page = await list(equalAmounts, {
        sort: byAmount,
        page: { first: 3, after },
      });
      seen.push(...idsOf(page));
      if (!page.hasNextPage) break;
      after = page.endCursor ?? undefined;
    }

    expect(seen).toHaveLength(7);
    expect(new Set(seen)).toEqual(new Set(equalAmounts.map((tx) => tx.id)));
    expect(seen).toEqual(
      (await list(equalAmounts, { sort: byAmount })).items.map((tx) => tx.id),
    );
  });

  it("walks backward to the same pages", async () => {
    const all = idsOf(await list(equalAmounts, { sort: byAmount }));
    const last = await list(equalAmounts, {
      sort: byAmount,
      page: { last: 3 },
    });
    const before = await list(equalAmounts, {
      sort: byAmount,
      page: { last: 3, before: last.startCursor ?? undefined },
    });

    expect(idsOf(last)).toEqual(all.slice(4));
    expect(idsOf(before)).toEqual(all.slice(1, 4));
    expect(before).toMatchObject({ hasNextPage: true, hasPreviousPage: true });
  });

  it("reports whether there are pages either side", async () => {
    const firstPage = await list(equalAmounts, { page: { first: 3 } });
    const lastPage = await list(equalAmounts, {
      page: { first: 3, after: firstPage.endCursor ?? undefined },
    });
    const finalPage = await list(equalAmounts, {
      page: { first: 3, after: lastPage.endCursor ?? undefined },
    });

    expect(firstPage).toMatchObject({
      hasNextPage: true,
      hasPreviousPage: false,
    });
    expect(lastPage).toMatchObject({
      hasNextPage: true,
      hasPreviousPage: true,
    });
    expect(finalPage).toMatchObject({
      hasNextPage: false,
      hasPreviousPage: true,
    });
    expect(finalPage.items).toHaveLength(1);
  });

  it("holds 25 by default and at most 100", async () => {
    const many = Array.from({ length: 130 }, () =>
      buildTransaction("2026-12-02", 100),
    );

    expect((await list(many)).items).toHaveLength(25);
    expect((await list(many, { page: { first: 500 } })).items).toHaveLength(
      100,
    );
  });

  it("starts again when the filter changes", async () => {
    const page = await list(equalAmounts, { page: { first: 3 } });
    const filtered = await list(equalAmounts, {
      filter: { search: "shop" },
      page: { first: 3 },
    });

    expect(page.endCursor).toBe(filtered.endCursor);
    expect(filtered.hasPreviousPage).toBe(false);
  });

  it.each([
    { after: "not-a-cursor" },
    { before: "dHhfbWlzc2luZw" },
    { after: "" },
  ])("rejects the cursor %o", async (page) => {
    await expect(
      list(equalAmounts, { page: { first: 3, ...page } }),
    ).rejects.toMatchObject({ code: "INVALID_CURSOR" });
  });

  it.each([{ first: 0 }, { first: -1 }, { last: 0 }, { first: 2, last: 2 }])(
    "rejects the page size %o",
    async (page) => {
      await expect(list(equalAmounts, { page })).rejects.toMatchObject({
        code: "INVALID_PAGE_SIZE",
      });
    },
  );
});
