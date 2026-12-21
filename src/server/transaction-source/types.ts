export type TransactionType =
  "CARD_PURCHASE" | "DEBIT_ORDER" | "TRANSFER" | "FEE" | "SALARY";

export type TransactionDirection = "DEBIT" | "CREDIT";

export type Category = {
  id: string;
  name: string;
  kind: "SPENDING" | "INCOME";
};

export type TransactionStatus = "COMPLETED" | "PENDING" | "DECLINED";

export type Transaction = {
  id: string;
  type: TransactionType;
  occurredAt: string;
  status: TransactionStatus;
  postedOn: string | null;
  merchant: string;
  description: string;
  longDescription: string;
  categoryId: string;
  amountCents: number;
  direction: TransactionDirection;
};

export type Customer = {
  id: string;
  displayName: string;
  description: string;
};

export type Account = {
  id: string;
  name: string;
  currency: "ZAR";
  availableBalanceCents: number;
  currentBalanceCents: number;
  availableRange: DateRange;
};

// Calendar dates in Johannesburg, both ends included.
export type DateRange = { from: string; to: string };

export type ListTransactionsParams = {
  range: DateRange;
  first: number;
  after?: string;
};

export type TransactionPage = {
  items: Transaction[];
  endCursor: string | null;
  hasNextPage: boolean;
};

// The bank's API as the app sees it: newest first, one page at a time.
// Sorting, search and filters belong to the spending service, not here.
export interface TransactionSource {
  getCustomer(customerId: string): Promise<Customer>;
  getAccount(customerId: string): Promise<Account>;
  listTransactions(
    customerId: string,
    params: ListTransactionsParams,
  ): Promise<TransactionPage>;
  getTransaction(customerId: string, id: string): Promise<Transaction | null>;
  listCategories(): Promise<Category[]>;
}
