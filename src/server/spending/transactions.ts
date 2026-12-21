import "server-only";
import type {
  DateRange,
  Transaction,
  TransactionSource,
} from "@/server/transaction-source/types";
import { toJohannesburgDate } from "@/utils/dates";

// The largest page the source returns.
const PAGE_SIZE = 100;

// A transaction that counts towards totals, with the Johannesburg calendar
// date it happened on.
export type CountedTransaction = Transaction & { date: string };

// Every transaction that happened in the range, read page by page. Declined
// ones never moved money, so they are left out here and nowhere counts them.
// A transaction belongs to the day it happened, not the day it was posted.
export async function listCountedTransactions(
  source: TransactionSource,
  customerId: string,
  range: DateRange,
): Promise<CountedTransaction[]> {
  const counted: CountedTransaction[] = [];
  let after: string | undefined;

  while (true) {
    const page = await source.listTransactions(customerId, {
      range,
      first: PAGE_SIZE,
      after,
    });

    for (const transaction of page.items) {
      const date = toJohannesburgDate(new Date(transaction.occurredAt));
      if (
        transaction.status !== "DECLINED" &&
        date >= range.from &&
        date <= range.to
      ) {
        counted.push({ ...transaction, date });
      }
    }

    if (!page.hasNextPage) return counted;
    // Without a cursor the next request would return the same page forever.
    if (page.endCursor === null) {
      throw new Error("Transaction page has more items but no end cursor");
    }
    after = page.endCursor;
  }
}

export const isSpending = (transaction: Transaction) =>
  transaction.direction === "DEBIT";

export const isIncome = (transaction: Transaction) =>
  transaction.direction === "CREDIT";

export const sumCents = (transactions: Transaction[]) =>
  transactions.reduce((sum, transaction) => sum + transaction.amountCents, 0);
