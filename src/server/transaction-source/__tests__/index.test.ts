// @vitest-environment node
import { describe, expect, it } from "vitest";
import { DEMO_CUSTOMERS, GUEST_CUSTOMER_ID, createTransactionSource } from "..";

const SAMPLE = "cus_7Kq2mX9pLt";
const NEW_CUSTOMER = "cus_Vb4nR8wEyc";
const SLOW_CONNECTION = "cus_3HdT6jZuQa";
const SERVICE_PROBLEM = "cus_Pm9sL2fGkx";
const OVERDRAWN = "cus_Wy5cN7rBhe";

const NOW = new Date("2026-12-17T16:09:00+02:00");
const THIS_MONTH = { from: "2026-12-01", to: "2026-12-17" };
const LAST_THREE_MONTHS = { from: "2026-10-01", to: "2026-12-17" };

function setup() {
  const waits: number[] = [];
  const source = createTransactionSource({
    now: () => NOW,
    wait: async (ms) => {
      waits.push(ms);
    },
  });
  return { source, waits };
}

describe("demo scenarios", () => {
  it("lists the five demo customers with their description", () => {
    expect(DEMO_CUSTOMERS).toEqual([
      {
        id: SAMPLE,
        name: "Thandi Mokoena",
        description: "sample customer",
        displayName: "Thandi Mokoena - sample customer",
      },
      {
        id: NEW_CUSTOMER,
        name: "Pieter van der Merwe",
        description: "new customer",
        displayName: "Pieter van der Merwe - new customer",
      },
      {
        id: SLOW_CONNECTION,
        name: "Jade Smith",
        description: "slow connection",
        displayName: "Jade Smith - slow connection",
      },
      {
        id: SERVICE_PROBLEM,
        name: "Sipho Dlamini",
        description: "service problem",
        displayName: "Sipho Dlamini - service problem",
      },
      {
        id: OVERDRAWN,
        name: "Lerato Khumalo",
        description: "overdrawn",
        displayName: "Lerato Khumalo - overdrawn",
      },
    ]);
  });

  it("signs guests in as the sample customer", () => {
    expect(GUEST_CUSTOMER_ID).toBe(SAMPLE);
  });

  it("serves the sample customer without delay", async () => {
    const { source, waits } = setup();
    const page = await source.listTransactions(SAMPLE, {
      range: LAST_THREE_MONTHS,
      first: 10,
    });
    expect(page.items).toHaveLength(10);
    await source.getAccount(SAMPLE);
    expect(waits).toEqual([]);
  });

  it("gives the new customer no transactions", async () => {
    const { source } = setup();
    const page = await source.listTransactions(NEW_CUSTOMER, {
      range: THIS_MONTH,
      first: 10,
    });
    expect(page.items).toEqual([]);
  });

  it("delays every customer request for the slow connection by 2000 ms", async () => {
    const { source, waits } = setup();
    const page = await source.listTransactions(SLOW_CONNECTION, {
      range: THIS_MONTH,
      first: 1,
    });
    await source.getAccount(SLOW_CONNECTION);
    await source.getTransaction(SLOW_CONNECTION, page.items[0].id);
    await source.getCustomer(SLOW_CONNECTION);
    expect(waits).toEqual([2_000, 2_000, 2_000, 2_000]);

    await source.listCategories();
    expect(waits).toHaveLength(4);
  });

  it("still serves last month up to the 7th for the service problem", async () => {
    const source = createTransactionSource({
      now: () => new Date("2027-01-05T09:00:00+02:00"),
    });
    const defaultPeriod = await source.listTransactions(SERVICE_PROBLEM, {
      range: { from: "2026-12-01", to: "2027-01-05" },
      first: 10,
    });
    expect(defaultPeriod.items.length).toBeGreaterThan(0);
    await expect(
      source.listTransactions(SERVICE_PROBLEM, {
        range: { from: "2026-11-30", to: "2027-01-05" },
        first: 10,
      }),
    ).rejects.toMatchObject({ code: "SERVICE_UNAVAILABLE" });
  });

  it("fails every read before the default period for the service problem", async () => {
    const { source } = setup();
    const params = { range: LAST_THREE_MONTHS, first: 10 };
    await expect(
      source.listTransactions(SERVICE_PROBLEM, params),
    ).rejects.toMatchObject({ code: "SERVICE_UNAVAILABLE" });
    // A retry fails the same way, so the error state stays on screen.
    await expect(
      source.listTransactions(SERVICE_PROBLEM, params),
    ).rejects.toMatchObject({ code: "SERVICE_UNAVAILABLE" });

    const thisMonth = await source.listTransactions(SERVICE_PROBLEM, {
      range: THIS_MONTH,
      first: 10,
    });
    expect(thisMonth.items.length).toBeGreaterThan(0);
    await expect(source.getAccount(SERVICE_PROBLEM)).resolves.toBeDefined();
  });

  it("shows the overdrawn customer with a negative balance", async () => {
    const { source } = setup();
    const account = await source.getAccount(OVERDRAWN);
    expect(account.availableBalanceCents).toBeLessThan(0);
  });
});
