import "server-only";
import type {
  DateRange,
  Transaction,
  TransactionSource,
} from "@/server/transaction-source/types";
import { toJohannesburgDate } from "@/utils/dates";

const PAGE_SIZE = 100;

export type CountedTransaction = Transaction & { date: string };

export async function listTransactionsInRange(
  source: TransactionSource,
  customerId: string,
  range: DateRange,
): Promise<CountedTransaction[]> {
  const listed: CountedTransaction[] = [];
  let after: string | undefined;

  while (true) {
    const page = await source.listTransactions(customerId, {
      range,
      first: PAGE_SIZE,
      after,
    });

    for (const transaction of page.items) {
      const date = toJohannesburgDate(new Date(transaction.occurredAt));
      if (date >= range.from && date <= range.to) {
        listed.push({ ...transaction, date });
      }
    }

    if (!page.hasNextPage) return listed;
    if (page.endCursor === null) {
      throw new Error("Transaction page has more items but no end cursor");
    }
    after = page.endCursor;
  }
}

export async function listCountedTransactions(
  source: TransactionSource,
  customerId: string,
  range: DateRange,
): Promise<CountedTransaction[]> {
  const listed = await listTransactionsInRange(source, customerId, range);
  return listed.filter((transaction) => transaction.status !== "DECLINED");
}

export const isSpending = (transaction: Transaction) =>
  transaction.direction === "DEBIT";

export const isIncome = (transaction: Transaction) =>
  transaction.direction === "CREDIT";

export const sumCents = (transactions: Transaction[]) =>
  transactions.reduce((sum, transaction) => sum + transaction.amountCents, 0);
