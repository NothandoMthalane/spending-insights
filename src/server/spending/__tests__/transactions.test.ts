import { describe, expect, it, vi } from "vitest";
import { listCountedTransactions } from "../transactions";
import { buildTransaction, createFakeSource } from "./fake-source";

const DECEMBER = { from: "2026-12-01", to: "2026-12-31" };

describe("listCountedTransactions", () => {
  it("walks every page of the range", async () => {
    const transactions = Array.from({ length: 250 }, (_, index) =>
      buildTransaction(
        `2026-12-${String((index % 28) + 1).padStart(2, "0")}`,
        100,
      ),
    );
    const { source } = createFakeSource(transactions);
    const list = vi.spyOn(source, "listTransactions");

    const counted = await listCountedTransactions(source, "cus_1", DECEMBER);

    expect(counted).toHaveLength(250);
    expect(new Set(counted.map((tx) => tx.id)).size).toBe(250);
    expect(list).toHaveBeenCalledTimes(3);
    expect(list.mock.calls.map(([, params]) => params.first)).toEqual([
      100, 100, 100,
    ]);
    expect(list.mock.calls[0][1].after).toBeUndefined();
    expect(list.mock.calls[1][1].after).toBe(counted[99].id);
  });

  it("leaves out declined transactions and keeps pending ones", async () => {
    const { source } = createFakeSource([
      buildTransaction("2026-12-02", 100),
      buildTransaction("2026-12-03", 200, {
        status: "PENDING",
        postedOn: null,
      }),
      buildTransaction("2026-12-04", 300, { status: "DECLINED" }),
      buildTransaction("2026-12-05", 400, { direction: "CREDIT" }),
    ]);

    const counted = await listCountedTransactions(source, "cus_1", DECEMBER);

    expect(counted.map((tx) => tx.amountCents).sort()).toEqual([100, 200, 400]);
  });

  it("places a transaction by its Johannesburg date, not its posting date", async () => {
    // 23:30 UTC on 30 November is 01:30 on 1 December in Johannesburg.
    const lateNight = buildTransaction("2026-12-01", 500, {
      occurredAt: "2026-11-30T23:30:00Z",
      postedOn: "2026-12-03",
    });
    // Happened on 31 December, posted in January: still December.
    const postedLater = buildTransaction("2026-12-31", 700, {
      postedOn: "2027-01-02",
    });
    const { source } = createFakeSource([lateNight, postedLater]);

    const counted = await listCountedTransactions(source, "cus_1", DECEMBER);

    expect(counted.map((tx) => tx.id).sort()).toEqual(
      [lateNight.id, postedLater.id].sort(),
    );
    expect(counted.map((tx) => tx.date).sort()).toEqual([
      "2026-12-01",
      "2026-12-31",
    ]);
  });

  it("drops anything the source returns outside the range", async () => {
    const { source } = createFakeSource([]);
    vi.spyOn(source, "listTransactions").mockResolvedValue({
      items: [
        buildTransaction("2026-12-10", 100),
        buildTransaction("2026-11-30", 200),
      ],
      endCursor: null,
      hasNextPage: false,
    });

    const counted = await listCountedTransactions(source, "cus_1", DECEMBER);

    expect(counted.map((tx) => tx.amountCents)).toEqual([100]);
  });

  it("fails rather than loop when a page has more but no cursor", async () => {
    const { source } = createFakeSource([]);
    vi.spyOn(source, "listTransactions").mockResolvedValue({
      items: [],
      endCursor: null,
      hasNextPage: true,
    });

    await expect(
      listCountedTransactions(source, "cus_1", DECEMBER),
    ).rejects.toThrow();
  });
});
