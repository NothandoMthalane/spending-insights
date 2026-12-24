"use client";

import { useQuery } from "@apollo/client/react";
import { Suspense, useCallback, type ReactNode } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  TransactionCategoriesDocument,
  TransactionsDocument,
} from "@/__generated__/graphql";
import { TransactionControls } from "./components/transaction-controls";
import { TransactionsCard } from "./components/transactions-card";
import { useSearchText } from "./hooks/use-search-text";
import type { TransactionsResult } from "./types";
import {
  buildTransactionsVariables,
  parseTransactionParams,
} from "./utils/transaction-params";
import {
  buildSearchHref,
  buildTransactionControls,
} from "./utils/transaction-controls";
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
  const { data } = useQuery(TransactionCategoriesDocument);
  const commitSearch = useCallback(
    (text: string) =>
      router.push(buildSearchHref(new URLSearchParams(result.search), text)),
    [router, result.search],
  );
  const { text, setText } = useSearchText(
    result.params.search ?? "",
    commitSearch,
  );
  return (
    <>
      <TransactionControls
        controls={buildTransactionControls(
          new URLSearchParams(result.search),
          data?.categories ?? [],
        )}
        searchText={text}
        onSearchChange={setText}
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
