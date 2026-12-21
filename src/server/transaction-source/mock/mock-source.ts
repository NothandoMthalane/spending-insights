import "server-only";
import { startOfMonth, toJohannesburgDate } from "@/utils/dates";
import { buildError } from "@/utils/errors";
import type {
  Account,
  Category,
  Customer,
  Transaction,
  TransactionSource,
} from "../types";
import categoriesJson from "./data/categories.json";
import customersJson from "./data/customers.json";
import { buildLedger, historyStart } from "./ledger";

type MockCustomer = {
  id: string;
  accountId: string;
  name: string;
  description: string;
  currentBalanceCents: number;
  hasTransactions: boolean;
};

export const MOCK_CUSTOMERS = customersJson as MockCustomer[];
const CATEGORIES = categoriesJson as Category[];

const MAX_PAGE_SIZE = 100;

const signed = (tx: Transaction) =>
  tx.direction === "CREDIT" ? tx.amountCents : -tx.amountCents;

export function createMockSource(now: () => Date): TransactionSource {
  function customerOf(customerId: string): MockCustomer {
    const customer = MOCK_CUSTOMERS.find((c) => c.id === customerId);
    if (!customer) throw buildError("UNKNOWN_CUSTOMER");
    return customer;
  }

  function transactionsOf(customerId: string): Transaction[] {
    return customerOf(customerId).hasTransactions
      ? buildLedger(customerId, now())
      : [];
  }

  return {
    async getCustomer(customerId): Promise<Customer> {
      const customer = customerOf(customerId);
      return {
        id: customer.id,
        displayName: customer.name,
        description: customer.description,
      };
    },

    async getAccount(customerId): Promise<Account> {
      const customer = customerOf(customerId);
      const today = toJohannesburgDate(now());
      // The current balance is stored, like a bank would return it. The
      // available balance also counts the payments that haven't cleared.
      const pendingNet = transactionsOf(customerId)
        .filter((tx) => tx.status === "PENDING")
        .reduce((sum, tx) => sum + signed(tx), 0);
      return {
        id: customer.accountId,
        name: "Main Account",
        currency: "ZAR",
        availableBalanceCents: customer.currentBalanceCents + pendingNet,
        currentBalanceCents: customer.currentBalanceCents,
        availableRange: {
          from: customer.hasTransactions
            ? historyStart(today)
            : startOfMonth(today),
          to: today,
        },
      };
    },

    async listTransactions(customerId, { range, first, after }) {
      const inRange = transactionsOf(customerId).filter((tx) => {
        const date = tx.occurredAt.slice(0, 10);
        return date >= range.from && date <= range.to;
      });

      // The cursor is the id of the last transaction on the previous page.
      let start = 0;
      if (after !== undefined) {
        const index = inRange.findIndex((tx) => tx.id === after);
        if (index === -1) throw buildError("INVALID_CURSOR");
        start = index + 1;
      }

      const size = Math.min(Math.max(first, 1), MAX_PAGE_SIZE);
      const items = inRange.slice(start, start + size);
      return {
        items,
        endCursor: items.at(-1)?.id ?? null,
        hasNextPage: start + size < inRange.length,
      };
    },

    async getTransaction(customerId, id) {
      return transactionsOf(customerId).find((tx) => tx.id === id) ?? null;
    },

    async listCategories() {
      return CATEGORIES.map((category) => ({ ...category }));
    },
  };
}
