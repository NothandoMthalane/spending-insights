import type {
  Category,
  DateRange,
  Transaction,
  TransactionSource,
} from "@/server/transaction-source/types";
import { toJohannesburgDate } from "@/utils/dates";

const PAGE_SIZE_LIMIT = 100;

export const CATEGORIES: Category[] = [
  { id: "groceries", name: "Groceries", kind: "SPENDING" },
  { id: "eating-out", name: "Eating out", kind: "SPENDING" },
  { id: "transport", name: "Transport", kind: "SPENDING" },
  { id: "household", name: "Household", kind: "SPENDING" },
  { id: "income", name: "Income", kind: "INCOME" },
];

let nextId = 0;

// A transaction at noon in Johannesburg on the given date, unless occurredAt
// is set.
export function buildTransaction(
  date: string,
  amountCents: number,
  overrides: Partial<Transaction> = {},
): Transaction {
  nextId += 1;
  return {
    id: `tx_${String(nextId).padStart(6, "0")}`,
    type: "CARD_PURCHASE",
    occurredAt: `${date}T12:00:00+02:00`,
    status: "COMPLETED",
    postedOn: date,
    merchant: "Shop",
    description: "Purchase",
    longDescription: "Purchase",
    categoryId: "groceries",
    amountCents,
    direction: "DEBIT",
    ...overrides,
  };
}

// An in-memory source that behaves like the real interface: filters by
// transaction date in Johannesburg, newest first, at most 100 a page. It
// records every range it was asked for.
export function createFakeSource(transactions: Transaction[]) {
  const requests: DateRange[] = [];
  const sorted = [...transactions].sort((a, b) =>
    a.occurredAt === b.occurredAt
      ? b.id.localeCompare(a.id)
      : new Date(b.occurredAt).getTime() - new Date(a.occurredAt).getTime(),
  );

  const source: TransactionSource = {
    async getCustomer() {
      throw new Error("not used");
    },
    async getAccount() {
      throw new Error("not used");
    },
    async getTransaction() {
      return null;
    },
    async listCategories() {
      return CATEGORIES;
    },
    async listTransactions(_customerId, { range, first, after }) {
      requests.push(range);
      const inRange = sorted.filter((tx) => {
        const date = toJohannesburgDate(new Date(tx.occurredAt));
        return date >= range.from && date <= range.to;
      });
      const start =
        after === undefined
          ? 0
          : inRange.findIndex((tx) => tx.id === after) + 1;
      const items = inRange.slice(
        start,
        start + Math.min(first, PAGE_SIZE_LIMIT),
      );
      return {
        items,
        endCursor: items.at(-1)?.id ?? null,
        hasNextPage: start + items.length < inRange.length,
      };
    },
  };

  return { source, requests };
}
