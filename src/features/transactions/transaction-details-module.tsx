"use client";

import { useQuery } from "@apollo/client/react";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { TransactionDetailsDocument } from "@/__generated__/graphql";
import { PageNotFound } from "@/components/page-not-found";
import { buttonVariants } from "@/design-system/ui/button";
import { TransactionDetailsCard } from "./components/transaction-details-card";
import { buildBackHref } from "./utils/transaction-back-href";
import { buildTransactionDetailsState } from "./utils/transaction-details";

function TransactionDetailsSection({ id }: { id: string }) {
  const backHref = buildBackHref(useSearchParams().get("from"));
  const { data, error, refetch } = useQuery(TransactionDetailsDocument, {
    variables: { id },
  });
  const state = buildTransactionDetailsState({
    transaction: data?.transaction,
    error,
    retry: () => void refetch().catch(() => {}),
  });

  if (state.status === "not-found") return <PageNotFound />;
  return (
    <>
      <Link
        href={backHref}
        className={buttonVariants({ variant: "link", className: "w-fit" })}
      >
        <ArrowLeft aria-hidden="true" className="size-4" />
        Back to transactions
      </Link>
      <TransactionDetailsCard state={state} />
    </>
  );
}

export function TransactionDetailsModule({ id }: { id: string }) {
  return (
    <div className="flex flex-col gap-4 desktop:gap-5">
      <Suspense
        fallback={<TransactionDetailsCard state={{ status: "loading" }} />}
      >
        <TransactionDetailsSection id={id} />
      </Suspense>
    </div>
  );
}
