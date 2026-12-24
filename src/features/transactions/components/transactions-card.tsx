import Link from "next/link";
import { Alert } from "@/design-system/ui/alert";
import { buttonVariants } from "@/design-system/ui/button";
import { Card } from "@/design-system/ui/card";
import { Skeleton } from "@/design-system/ui/skeleton";
import { cn } from "@/utils/cn";
import type { TransactionsState } from "../types";
import { TransactionList } from "./transaction-list";
import { TransactionPager } from "./transaction-pager";
import { TransactionTable } from "./transaction-table";

function Body({ state }: { state: TransactionsState }) {
  switch (state.status) {
    case "loading":
      return (
        <>
          <p className="sr-only">Loading your transactions</p>
          <Skeleton className="h-6 w-40" />
          <Skeleton className="mt-4 h-72" />
        </>
      );
    case "error":
      return (
        <Alert title="Couldn't load your transactions" onRetry={state.onRetry}>
          Check your connection and try again.
        </Alert>
      );
    case "bad-period":
      return (
        <Alert tone="empty" centered title="No transactions for this period">
          Choose another period above.
        </Alert>
      );
    case "empty":
      return state.clearHref ? (
        <Alert tone="empty" centered title="No transactions match">
          Try a different search, tab or category, or clear the filters to see
          everything in this period.
          <Link
            href={state.clearHref}
            className={cn(buttonVariants(), "mx-auto mt-3 flex w-fit")}
          >
            Clear filters
          </Link>
        </Alert>
      ) : (
        <Alert tone="empty" centered title="No transactions found">
          There are no transactions in this period. Choose another period to see
          more.
        </Alert>
      );
    case "ready":
      return (
        <>
          <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
            <h2 className="text-h2">{state.count}</h2>
            <dl className="flex flex-wrap gap-x-6">
              {state.totals.map((total) => (
                <div key={total.label} className="flex gap-2">
                  <dt className="text-small text-muted">{total.label}</dt>
                  <dd
                    className={cn(
                      "text-small font-semibold",
                      total.moneyIn && "text-down",
                    )}
                  >
                    {total.value}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
          <div className="mt-3">
            <TransactionList groups={state.groups} />
            <TransactionTable groups={state.groups} />
          </div>
          <TransactionPager paging={state.paging} />
        </>
      );
  }
}

export function TransactionsCard({ state }: { state: TransactionsState }) {
  const busy =
    state.status === "loading" ||
    (state.status === "ready" && state.refreshing);

  return (
    <Card>
      <section aria-label="Transactions" aria-busy={busy || undefined}>
        <Body state={state} />
      </section>
    </Card>
  );
}
