"use client";

import { useQuery } from "@apollo/client/react";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, type ReactNode } from "react";
import { TransactionsDocument } from "@/__generated__/graphql";
import { TransactionControls } from "./components/transaction-controls";
import { TransactionsCard } from "./components/transactions-card";
import type { TransactionsResult } from "./types";
import {
  buildTransactionsVariables,
  parseTransactionParams,
} from "./utils/transaction-params";
import { buildTransactionControls } from "./utils/transaction-controls";
import { buildTransactionsState } from "./utils/transactions";

function useTransactions(): TransactionsResult {
  const searchParams = useSearchParams();
  const params = parseTransactionParams(searchParams);
  const { data, previousData, loading, error, refetch } = useQuery(
    TransactionsDocument,
    { variables: buildTransactionsVariables(params) },
  );

  return {
    list: (data ?? previousData)?.transactions,
    params,
    search: searchParams.toString(),
    refreshing: loading,
    error,
    retry: () => void refetch().catch(() => {}),
  };
}

function TransactionsSection() {
  const router = useRouter();
  const result = useTransactions();
  return (
    <>
      <TransactionControls
        controls={buildTransactionControls(new URLSearchParams(result.search))}
        onSelect={(href) => router.push(href)}
      />
      <TransactionsCard state={buildTransactionsState(result)} />
    </>
  );
}

export function TransactionsModule({
  periodControl,
}: {
  periodControl: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-4 desktop:gap-5">
      <header>
        <h1 className="text-h1">Transactions</h1>
        <p className="text-muted">Everything that came in and went out</p>
      </header>
      {periodControl}
      <Suspense fallback={<TransactionsCard state={{ status: "loading" }} />}>
        <TransactionsSection />
      </Suspense>
    </div>
  );
}
