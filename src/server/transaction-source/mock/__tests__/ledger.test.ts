// @vitest-environment node
import { describe, expect, it } from "vitest";
import { addDays, toJohannesburgDate } from "@/utils/dates";
import type { Transaction } from "../../types";
import { buildLedger, historyStart } from "../ledger";

const SAMPLE = "cus_7Kq2mX9pLt";
const SLOW_CONNECTION = "cus_3HdT6jZuQa";
const OVERDRAWN = "cus_Wy5cN7rBhe";

const NOW = new Date("2026-12-21T12:00:00+02:00");
// Late enough that every month from March 2025 to February 2027 is complete.
const LATER = new Date("2027-03-05T15:00:00+02:00");

const dateOf = (tx: Transaction) => tx.occurredAt.slice(0, 10);
const inMonth = (ledger: Transaction[], month: string) =>
  ledger.filter((tx) => tx.occurredAt.startsWith(month));

describe("historyStart", () => {
  it("starts on the first of the month 24 months back", () => {
    expect(historyStart("2026-12-21")).toBe("2024-12-01");
    expect(historyStart("2027-01-03")).toBe("2025-01-01");
  });
});

describe("transaction status", () => {
  // The sample customer has card purchases on 17 and 18 Dec still pending.
  const ledger = buildLedger(SAMPLE, new Date("2026-12-18T18:00:00+02:00"));
  const yesterday = "2026-12-17";

  it("keeps card purchases from today and yesterday pending", () => {
    const recent = ledger.filter(
      (tx) =>
        tx.type === "CARD_PURCHASE" &&
        tx.status !== "DECLINED" &&
        dateOf(tx) >= yesterday,
    );
    expect(recent.length).toBeGreaterThan(0);
    for (const tx of recent) {
      expect(tx).toMatchObject({ status: "PENDING", postedOn: null });
    }
  });

  it("clears older card purchases two days after they happen", () => {
    const older = ledger.filter(
      (tx) =>
        tx.type === "CARD_PURCHASE" &&
        tx.status !== "DECLINED" &&
        dateOf(tx) < yesterday,
    );
    for (const tx of older) {
      expect(tx).toMatchObject({
        status: "COMPLETED",
        postedOn: addDays(dateOf(tx), 2),
      });
    }
  });

  it("posts debit orders, transfers, fees and salary on the day", () => {
    const others = ledger.filter((tx) => tx.type !== "CARD_PURCHASE");
    expect(new Set(others.map((tx) => tx.type))).toEqual(
      new Set(["DEBIT_ORDER", "TRANSFER", "FEE", "SALARY"]),
    );
    for (const tx of others) {
      expect(tx).toMatchObject({ status: "COMPLETED", postedOn: dateOf(tx) });
    }
  });

  it("never posts a declined payment", () => {
    const declined = buildLedger(OVERDRAWN, NOW).filter(
      (tx) => tx.status === "DECLINED",
    );
    expect(declined.length).toBeGreaterThan(0);
    for (const tx of declined) {
      expect(tx.postedOn).toBeNull();
      expect(tx).not.toHaveProperty("declined");
    }
  });
});

describe("each month", () => {
  it("varies between months and between customers", () => {
    const amounts = (ledger: Transaction[], month: string) =>
      inMonth(ledger, month).map((tx) => tx.amountCents);
    const sample = buildLedger(SAMPLE, LATER);
    expect(amounts(sample, "2026-11")).not.toEqual(amounts(sample, "2026-10"));
    expect(amounts(sample, "2026-11")).not.toEqual(
      amounts(buildLedger(SLOW_CONNECTION, LATER), "2026-11"),
    );
  });

  it("pays a salary of R65 000 on the 1st", () => {
    const salary = inMonth(buildLedger(SAMPLE, LATER), "2026-11").filter(
      (tx) => tx.type === "SALARY",
    );
    expect(salary).toHaveLength(1);
    expect(salary[0]).toMatchObject({
      amountCents: 6_500_000,
      direction: "CREDIT",
      categoryId: "income",
      occurredAt: "2026-11-01T00:01:00+02:00",
      longDescription: "Salary: Fynbos Engineering",
    });
  });

  it("pays every bill once a month on its usual day, and only electricity and Claude Pro change in amount", () => {
    const bills: [merchant: string, day: string, time: string][] = [
      ["Fynbos Engineering", "01", "00:01"],
      ["Home loan repayment", "01", "00:05"],
      ["Vehicle finance repayment", "01", "00:10"],
      ["Municipal rates", "01", "00:15"],
      ["Body corporate levy", "01", "00:20"],
      ["Fibre internet", "01", "00:25"],
      ["Home insurance", "02", "06:00"],
      ["Netflix", "05", "07:12"],
      ["YouTube Premium", "11", "07:30"],
      ["Claude Pro", "14", "09:00"],
      ["Prepaid electricity", "15", "18:20"],
    ];
    const ledger = buildLedger(SAMPLE, LATER);
    const months = Array.from({ length: 24 }, (_, index) =>
      new Date(Date.UTC(2025, 2 + index, 1)).toISOString().slice(0, 7),
    );

    const varying = bills.filter(([merchant, day, time]) => {
      const amounts = months.map((month) => {
        const paid = ledger.filter(
          (tx) =>
            tx.merchant === merchant &&
            tx.occurredAt === `${month}-${day}T${time}:00+02:00`,
        );
        expect(paid, `${merchant} in ${month}`).toHaveLength(1);
        return paid[0].amountCents;
      });
      return new Set(amounts).size > 1;
    });
    expect(varying.map(([merchant]) => merchant)).toEqual([
      "Claude Pro",
      "Prepaid electricity",
    ]);
  });

  it("describes a card purchase with its merchant and place", () => {
    const purchase = buildLedger(SAMPLE, LATER).find(
      (tx) => tx.merchant === "Fresh Basket",
    );
    expect(purchase?.longDescription).toBe(
      "Card purchase: Fresh Basket, Claremont",
    );
  });

  it("gives every transaction a unique id and whole cents", () => {
    const ledger = buildLedger(SAMPLE, LATER);
    expect(new Set(ledger.map((tx) => tx.id)).size).toBe(ledger.length);
    expect(ledger.every((tx) => Number.isInteger(tx.amountCents))).toBe(true);
  });

  it("keeps February inside its 28 days", () => {
    const february = inMonth(buildLedger(SAMPLE, LATER), "2026-02");
    expect(february.length).toBeGreaterThan(0);
    expect(february.every((tx) => dateOf(tx) <= "2026-02-28")).toBe(true);
  });

  it("has 30 to 50 payments every full month", () => {
    const ledger = buildLedger(SAMPLE, LATER);
    for (let index = 0; index < 24; index++) {
      const month = new Date(Date.UTC(2025, 2 + index, 1))
        .toISOString()
        .slice(0, 7);
      const payments = inMonth(ledger, month).filter(
        (tx) => tx.direction === "DEBIT",
      );
      expect(payments.length).toBeGreaterThanOrEqual(30);
      expect(payments.length).toBeLessThanOrEqual(50);
    }
  });
});

describe("buildLedger", () => {
  it("covers 24 full months plus this month, up to now", () => {
    const ledger = buildLedger(SAMPLE, NOW);
    const dates = ledger.map((tx) => tx.occurredAt.slice(0, 10));
    expect(dates.some((date) => date.startsWith("2024-12"))).toBe(true);
    expect(dates.every((date) => date >= "2024-12-01")).toBe(true);
    expect(ledger.every((tx) => new Date(tx.occurredAt) <= NOW)).toBe(true);
  });

  it("has nothing in the future in South African time", () => {
    const now = new Date("2026-12-14T08:30:00+02:00");
    const ledger = buildLedger(SAMPLE, now);
    expect(ledger.every((tx) => new Date(tx.occurredAt) <= now)).toBe(true);
    expect(
      ledger.some(
        (tx) =>
          tx.merchant === "Claude Pro" && tx.occurredAt.startsWith("2026-12"),
      ),
    ).toBe(false);
  });

  it("lists the newest first", () => {
    const ledger = buildLedger(SAMPLE, NOW);
    for (let i = 1; i < ledger.length; i++) {
      const [newer, older] = [ledger[i - 1], ledger[i]];
      expect(newer.occurredAt >= older.occurredAt).toBe(true);
      if (newer.occurredAt === older.occurredAt) {
        expect(newer.id > older.id).toBe(true);
      }
    }
  });

  it("keeps past months the same as time passes", () => {
    const november = (now: Date) =>
      buildLedger(SAMPLE, now).filter((tx) =>
        tx.occurredAt.startsWith("2026-11"),
      );
    expect(november(NOW)).toEqual(
      november(new Date("2027-01-10T09:00:00+02:00")),
    );
  });

  it("gives the sample customer no declined payments", () => {
    expect(
      buildLedger(SAMPLE, NOW).some((tx) => tx.status === "DECLINED"),
    ).toBe(false);
  });

  it.each([NOW, new Date("2027-03-05T15:00:00+02:00")])(
    "tells the overdrawn story relative to %s",
    (now) => {
      const ledger = buildLedger(OVERDRAWN, now);
      const threeMonthsAgo = addDays(toJohannesburgDate(now), -90);
      const declined = ledger.filter((tx) => tx.status === "DECLINED");
      expect(declined.length).toBeGreaterThanOrEqual(3);
      expect(declined.length).toBeLessThanOrEqual(5);
      for (const tx of declined) {
        expect(tx.type).toBe("CARD_PURCHASE");
        expect(tx.postedOn).toBeNull();
        expect(tx.occurredAt.slice(0, 10) >= threeMonthsAgo).toBe(true);
      }

      const topUp = ledger.find(
        (tx) => tx.description === "Transfer from Savings account",
      );
      expect(topUp).toMatchObject({
        type: "TRANSFER",
        direction: "CREDIT",
        categoryId: "income",
        status: "COMPLETED",
      });
      const day = topUp!.occurredAt.slice(0, 10);
      const groceries = ledger.filter(
        (tx) =>
          tx.merchant === "Fresh Basket" &&
          tx.occurredAt.startsWith(day) &&
          tx.amountCents === 156_780,
      );
      const [retry, failed] = groceries;
      expect(failed.status).toBe("DECLINED");
      expect(retry.status).not.toBe("DECLINED");
      expect(failed.occurredAt < topUp!.occurredAt).toBe(true);
      expect(topUp!.occurredAt < retry.occurredAt).toBe(true);
    },
  );
});
