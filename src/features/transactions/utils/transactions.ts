import { formatDate, formatMonth, toJohannesburgDate } from "@/utils/dates";
import { isBadPeriodError } from "@/utils/is-bad-period-error";
import { formatMoney, formatMoneyRounded } from "@/utils/money";
import type {
  TransactionGroup,
  TransactionList,
  TransactionPaging,
  TransactionParams,
  TransactionRow,
  TransactionsResult,
  TransactionsState,
  TransactionTotal,
} from "../types";
import { buildClearFiltersHref } from "./transaction-controls";
import { buildDetailsHref } from "./transaction-back-href";
import { buildPageHref } from "./transaction-params";

type TransactionNode = TransactionList["edges"][number]["node"];

function buildRow(node: TransactionNode, search: string): TransactionRow {
  const declined = node.status === "DECLINED";
  const moneyIn = node.direction === "CREDIT" && !declined;
  const amount = formatMoney(node.amount.amountCents);
  return {
    id: node.id,
    href: buildDetailsHref(node.id, search),
    merchant: node.merchant,
    categoryId: node.category.id,
    categoryName: node.category.name,
    date: formatDate(node.occurredAt),
    amount: moneyIn ? `+${amount}` : amount,
    kind: declined ? "declined" : moneyIn ? "money-in" : "money-out",
    pending: node.status === "PENDING",
  };
}

function buildGroups(
  nodes: TransactionNode[],
  byMonth: boolean,
  search: string,
): TransactionGroup[] {
  if (!byMonth) {
    return [
      {
        id: "all",
        heading: null,
        rows: nodes.map((node) => buildRow(node, search)),
      },
    ];
  }
  const groups: TransactionGroup[] = [];
  for (const node of nodes) {
    const id = toJohannesburgDate(new Date(node.occurredAt)).slice(0, 7);
    const row = buildRow(node, search);
    const last = groups.at(-1);
    if (last?.id === id) last.rows.push(row);
    else groups.push({ id, heading: formatMonth(id), rows: [row] });
  }
  return groups;
}

function buildTotals(
  list: TransactionList,
  { direction }: TransactionParams,
): TransactionTotal[] {
  const moneyIn = {
    label: "Money in",
    value: formatMoneyRounded(list.totalIncome.amountCents),
    moneyIn: true,
  };
  const moneyOut = {
    label: "Money out",
    value: formatMoneyRounded(list.totalSpent.amountCents),
    moneyIn: false,
  };
  if (direction === "CREDIT") return [moneyIn];
  if (direction === "DEBIT") return [moneyOut];
  return [moneyIn, moneyOut];
}

function buildPaging(
  list: TransactionList,
  search: string,
  refreshing: boolean,
): TransactionPaging {
  if (refreshing) return { previousHref: null, nextHref: null };
  const { startCursor, endCursor, hasNextPage, hasPreviousPage } =
    list.pageInfo;
  const params = new URLSearchParams(search);
  return {
    previousHref:
      hasPreviousPage && startCursor
        ? buildPageHref(params, { before: startCursor })
        : null,
    nextHref:
      hasNextPage && endCursor
        ? buildPageHref(params, { after: endCursor })
        : null,
  };
}

export function buildTransactionsState({
  list,
  params,
  search,
  refreshing,
  error,
  retry,
}: TransactionsResult): TransactionsState {
  if (error) {
    return isBadPeriodError(error)
      ? { status: "bad-period" }
      : { status: "error", onRetry: retry };
  }
  if (!list) return { status: "loading" };
  if (list.totalCount === 0) {
    return {
      status: "empty",
      clearHref: buildClearFiltersHref(new URLSearchParams(search)),
    };
  }

  return {
    status: "ready",
    count: `${list.totalCount} ${list.totalCount === 1 ? "transaction" : "transactions"}`,
    totals: buildTotals(list, params),
    groups: buildGroups(
      list.edges.map((edge) => edge.node),
      params.sort.startsWith("date"),
      search,
    ),
    paging: buildPaging(list, search, refreshing),
    refreshing,
  };
}
