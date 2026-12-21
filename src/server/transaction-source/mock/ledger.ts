import "server-only";
import { addDays, toJohannesburgDate } from "@/utils/dates";
import type {
  Transaction,
  TransactionDirection,
  TransactionType,
} from "../types";
import billsJson from "./data/bills.json";
import merchantsJson from "./data/merchants.json";
import scriptedJson from "./data/scripted-transactions.json";
import { createRandom } from "./random";

// What every payment is made from, whether it's a bill, a generated purchase or
// a scripted one. toTransaction turns it into what the bank returns.
type Row = {
  id: string;
  date: string;
  time: string;
  type: TransactionType;
  direction: TransactionDirection;
  categoryId: string;
  merchant: string;
  place?: string;
  description?: string;
  amountCents: number;
  declined?: boolean;
};

type Bill = Omit<Row, "id" | "date" | "amountCents"> & {
  day: number;
  minCents: number;
  maxCents: number;
};

type Merchant = {
  name: string;
  place?: string;
  description?: string;
  minCents: number;
  maxCents: number;
};

type CategoryPlan = {
  categoryId: string;
  type: TransactionType;
  minCount: number;
  maxCount: number;
  merchants: Merchant[];
};

// Hand-written transactions, dated relative to today so the story is always
// recent, whatever day the demo runs.
type ScriptedRow = Omit<Row, "date"> & { daysAgo: number };

const BILLS = billsJson as Bill[];
const CATEGORY_PLANS = merchantsJson as CategoryPlan[];
const SCRIPTED = scriptedJson as Record<string, ScriptedRow[]>;

const MONTHS_OF_HISTORY = 24;
// Card purchases clear two days after they happen, so today's and
// yesterday's are still pending.
const CARD_CLEARING_DAYS = 2;

const TYPE_LABELS: Record<TransactionType, string> = {
  CARD_PURCHASE: "Card purchase",
  DEBIT_ORDER: "Debit order",
  TRANSFER: "Transfer",
  FEE: "Fee",
  SALARY: "Salary",
};

const pad = (value: number) => String(value).padStart(2, "0");
const pad3 = (value: number) => String(value).padStart(3, "0");

function daysInMonth(month: string): number {
  const [year, monthNumber] = month.split("-").map(Number);
  return new Date(Date.UTC(year, monthNumber, 0)).getUTCDate();
}

function addMonths(month: string, delta: number): string {
  const [year, monthNumber] = month.split("-").map(Number);
  const index = year * 12 + monthNumber - 1 + delta;
  return `${Math.floor(index / 12)}-${pad((index % 12) + 1)}`;
}

export function historyStart(today: string): string {
  return `${addMonths(today.slice(0, 7), -MONTHS_OF_HISTORY)}-01`;
}

function toTransaction(row: Row, today: string): Transaction {
  const postedOn =
    row.type === "CARD_PURCHASE"
      ? addDays(row.date, CARD_CLEARING_DAYS)
      : row.date;
  const status = row.declined
    ? "DECLINED"
    : postedOn <= today
      ? "COMPLETED"
      : "PENDING";
  const place = row.place ? `, ${row.place}` : "";
  return {
    id: row.id,
    type: row.type,
    occurredAt: `${row.date}T${row.time}:00+02:00`,
    status,
    postedOn: status === "COMPLETED" ? postedOn : null,
    merchant: row.merchant,
    description: row.description ?? row.merchant,
    longDescription: `${TYPE_LABELS[row.type]}: ${row.merchant}${place}`,
    categoryId: row.categoryId,
    amountCents: row.amountCents,
    direction: row.direction,
  };
}

// The whole month. Its random numbers come from the customer's ID and the
// month, so a month never changes.
// The ledger cuts off whatever hasn't happened yet.
function buildMonth(customerId: string, month: string): Row[] {
  const random = createRandom(`${customerId}:${month}`);
  const rows: Row[] = [];
  const nextId = () => `${customerId}-${month}-${pad3(rows.length + 1)}`;

  for (const { day, minCents, maxCents, ...bill } of BILLS) {
    rows.push({
      ...bill,
      id: nextId(),
      date: `${month}-${pad(day)}`,
      amountCents: random.int(minCents, maxCents),
    });
  }

  const days = daysInMonth(month);
  for (const plan of CATEGORY_PLANS) {
    const count = random.int(plan.minCount, plan.maxCount);
    for (let i = 0; i < count; i++) {
      // Keep the draws in this order: changing it changes every month's data.
      const merchant = random.pick(plan.merchants);
      rows.push({
        id: nextId(),
        date: `${month}-${pad(random.int(1, days))}`,
        time: `${pad(random.int(8, 20))}:${pad(random.int(0, 59))}`,
        type: plan.type,
        direction: "DEBIT",
        categoryId: plan.categoryId,
        merchant: merchant.name,
        place: merchant.place,
        description: merchant.description,
        amountCents: random.int(merchant.minCents, merchant.maxCents),
      });
    }
  }

  return rows;
}

// Plain string order: every occurredAt has the same +02:00 offset, and
// localeCompare would skip the hyphens in ids.
const descending = (a: string, b: string) => (a < b ? 1 : a > b ? -1 : 0);

const newestFirst = (a: Transaction, b: Transaction) =>
  descending(a.occurredAt, b.occurredAt) || descending(a.id, b.id);

export function buildLedger(customerId: string, now: Date): Transaction[] {
  const today = toJohannesburgDate(now);
  const rows: Row[] = (SCRIPTED[customerId] ?? []).map(
    ({ daysAgo, ...row }) => ({
      ...row,
      id: `${customerId}-${row.id}`,
      date: addDays(today, -daysAgo),
    }),
  );
  for (
    let month = historyStart(today).slice(0, 7);
    month <= today.slice(0, 7);
    month = addMonths(month, 1)
  ) {
    rows.push(...buildMonth(customerId, month));
  }

  return rows
    .map((row) => toTransaction(row, today))
    .filter((tx) => new Date(tx.occurredAt) <= now)
    .sort(newestFirst);
}
