import { formatDate } from "@/utils/dates";
import { formatMoney } from "@/utils/money";
import type {
  TransactionDetailsResult,
  TransactionDetailsState,
} from "../types";

const TYPE_LABELS = {
  CARD_PURCHASE: "Card purchase",
  DEBIT_ORDER: "Debit order",
  TRANSFER: "Transfer",
  FEE: "Fee",
  SALARY: "Salary",
};

export function buildTransactionDetailsState({
  transaction,
  error,
  retry,
}: TransactionDetailsResult): TransactionDetailsState {
  if (error) return { status: "error", onRetry: retry };
  if (transaction === undefined) return { status: "loading" };
  if (transaction === null) return { status: "not-found" };

  const declined = transaction.status === "DECLINED";
  const pending = transaction.status === "PENDING";
  const moneyIn = transaction.direction === "CREDIT" && !declined;
  const amount = formatMoney(transaction.amount.amountCents);
  const postedOn = transaction.postedOn
    ? formatDate(transaction.postedOn)
    : null;

  return {
    status: "ready",
    details: {
      merchant: transaction.merchant,
      categoryId: transaction.category.id,
      categoryName: transaction.category.name,
      amount: moneyIn ? `+${amount}` : amount,
      kind: declined ? "declined" : moneyIn ? "money-in" : "money-out",
      pending,
      fields: [
        { label: "Type", value: TYPE_LABELS[transaction.type] },
        { label: "Account", value: transaction.accountName },
        { label: "Date", value: formatDate(transaction.occurredAt) },
        ...(declined
          ? []
          : [
              {
                label: "Posting date",
                value: pending ? "Pending" : (postedOn ?? "Pending"),
              },
            ]),
        { label: "Description", value: transaction.description },
        { label: "Details", value: transaction.longDescription },
        { label: "Category", value: transaction.category.name },
      ],
      postingNote: pending
        ? "This payment already counts against your available balance."
        : null,
    },
  };
}
