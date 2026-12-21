// @vitest-environment node
import { describe, expect, it } from "vitest";
import type { Transaction } from "../../types";
import { createMockSource } from "../mock-source";

const SAMPLE = "cus_7Kq2mX9pLt";
const NEW_CUSTOMER = "cus_Vb4nR8wEyc";
const OVERDRAWN = "cus_Wy5cN7rBhe";

const NOW = new Date("2026-12-21T12:00:00+02:00");
const NOVEMBER = { from: "2026-11-01", to: "2026-11-30" };
const WHOLE_HISTORY = { from: "2024-12-01", to: "2026-12-21" };

const source = createMockSource(() => NOW);

describe("getCustomer", () => {
  it("returns the customer's name and description", async () => {
    await expect(source.getCustomer(SAMPLE)).resolves.toEqual({
      id: SAMPLE,
      displayName: "Thandi Mokoena",
      description: "sample customer",
    });
  });

  it("rejects an unknown customer", async () => {
    await expect(source.getCustomer("nobody")).rejects.toMatchObject({
      code: "UNKNOWN_CUSTOMER",
    });
  });
});

describe("getAccount", () => {
  it("returns the stored current balance, with pending payments in the available balance", async () => {
    // On 17 Dec the sample customer has R4,636.01 of card purchases pending.
    const account = await createMockSource(
      () => new Date("2026-12-17T16:09:00+02:00"),
    ).getAccount(SAMPLE);

    expect(account).toEqual({
      id: "acc_7Kq2mX9pLt",
      name: "Main Account",
      currency: "ZAR",
      currentBalanceCents: 1_872_050,
      availableBalanceCents: 1_408_449,
      availableRange: { from: "2024-12-01", to: "2026-12-17" },
    });
  });

  it.each([
    "2026-12-17T16:09:00+02:00",
    "2026-12-21T12:00:00+02:00",
    "2027-01-10T08:00:00+02:00",
    "2027-02-14T21:30:00+02:00",
  ])(
    "keeps the overdrawn customer between -R15 000 and -R1 000 on %s",
    async (now) => {
      const account = await createMockSource(() => new Date(now)).getAccount(
        OVERDRAWN,
      );
      expect(account.availableBalanceCents).toBeLessThan(-100_000);
      expect(account.availableBalanceCents).toBeGreaterThan(-1_500_000);
    },
  );

  it("gives the new customer only this month to look at", async () => {
    const account = await source.getAccount(NEW_CUSTOMER);
    expect(account.availableRange).toEqual({
      from: "2026-12-01",
      to: "2026-12-21",
    });
    expect(account.availableBalanceCents).toBe(0);
  });

  it("rejects an unknown customer", async () => {
    const unknown = { code: "UNKNOWN_CUSTOMER" };
    await expect(source.getAccount("nobody")).rejects.toMatchObject(unknown);
    await expect(
      source.listTransactions("nobody", { range: NOVEMBER, first: 10 }),
    ).rejects.toMatchObject(unknown);
    await expect(source.getTransaction("nobody", "x")).rejects.toMatchObject(
      unknown,
    );
  });
});

describe("listTransactions", () => {
  it("returns only the range, both ends included, newest first", async () => {
    const { items } = await source.listTransactions(SAMPLE, {
      range: NOVEMBER,
      first: 100,
    });
    const dates = items.map((tx) => tx.occurredAt.slice(0, 10));
    expect(dates[0]).toBe("2026-11-30");
    expect(dates.at(-1)).toBe("2026-11-01");
    expect([...dates].sort().reverse()).toEqual(dates);
  });

  it("pages through the range with no gaps or repeats", async () => {
    const all = await source.listTransactions(SAMPLE, {
      range: NOVEMBER,
      first: 100,
    });
    expect(all.hasNextPage).toBe(false);

    const walked: Transaction[] = [];
    let after: string | undefined;
    let hasNextPage = true;
    while (hasNextPage) {
      const page = await source.listTransactions(SAMPLE, {
        range: NOVEMBER,
        first: 7,
        after,
      });
      expect(page.endCursor).toBe(page.items.at(-1)?.id ?? null);
      walked.push(...page.items);
      after = page.endCursor ?? undefined;
      hasNextPage = page.hasNextPage;
    }
    expect(walked).toEqual(all.items);
  });

  it("returns at most 100 transactions a page", async () => {
    const page = await source.listTransactions(SAMPLE, {
      range: WHOLE_HISTORY,
      first: 500,
    });
    expect(page.items).toHaveLength(100);
    expect(page.hasNextPage).toBe(true);
  });

  it("returns an empty page when nothing matches", async () => {
    expect(
      await source.listTransactions(SAMPLE, {
        range: { from: "2020-01-01", to: "2020-01-31" },
        first: 10,
      }),
    ).toEqual({ items: [], endCursor: null, hasNextPage: false });
    expect(
      await source.listTransactions(NEW_CUSTOMER, {
        range: WHOLE_HISTORY,
        first: 10,
      }),
    ).toEqual({ items: [], endCursor: null, hasNextPage: false });
  });

  it("rejects a cursor that isn't in the range", async () => {
    await expect(
      source.listTransactions(SAMPLE, {
        range: NOVEMBER,
        first: 10,
        after: "not-a-transaction",
      }),
    ).rejects.toMatchObject({ code: "INVALID_CURSOR" });
  });

  it("rejects an empty cursor instead of starting again", async () => {
    await expect(
      source.listTransactions(SAMPLE, {
        range: NOVEMBER,
        first: 10,
        after: "",
      }),
    ).rejects.toMatchObject({ code: "INVALID_CURSOR" });
  });
});

describe("getTransaction", () => {
  it("finds a transaction by id, or returns null", async () => {
    const { items } = await source.listTransactions(SAMPLE, {
      range: NOVEMBER,
      first: 1,
    });
    expect(await source.getTransaction(SAMPLE, items[0].id)).toEqual(items[0]);
    expect(await source.getTransaction(SAMPLE, "missing")).toBeNull();
  });
});

describe("listCategories", () => {
  it("returns the ten spending categories and income", async () => {
    const categories = await source.listCategories();
    expect(categories.map((c) => c.name)).toEqual([
      "Groceries",
      "Eating out",
      "Transport",
      "Household",
      "Medical",
      "Personal",
      "Transfers",
      "Fees",
      "Loans",
      "Subscriptions",
      "Income",
    ]);
    expect(categories.filter((c) => c.kind === "INCOME")).toHaveLength(1);
  });
});
