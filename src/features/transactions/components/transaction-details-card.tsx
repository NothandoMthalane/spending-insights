import { CategoryAvatar } from "@/components/category-avatar";
import { Alert } from "@/design-system/ui/alert";
import { Card } from "@/design-system/ui/card";
import { Skeleton } from "@/design-system/ui/skeleton";
import type { TransactionDetailsState } from "../types";
import { TransactionAmount } from "./transaction-amount";
import { TransactionBadges } from "./transaction-badges";

function Body({ state }: { state: TransactionDetailsState }) {
  switch (state.status) {
    case "loading":
      return (
        <>
          <p className="sr-only">Loading the transaction</p>
          <Skeleton className="h-10 w-48" />
          <Skeleton className="mt-4 h-64" />
        </>
      );
    case "error":
      return (
        <Alert title="Couldn't load this transaction" onRetry={state.onRetry}>
          Check your connection and try again.
        </Alert>
      );
    case "not-found":
      return null;
    case "ready": {
      const { details } = state;
      return (
        <>
          <div className="flex items-center gap-3">
            <CategoryAvatar categoryId={details.categoryId} />
            <div className="min-w-0">
              <h1 className="text-h2 break-words">{details.merchant}</h1>
              <TransactionBadges
                kind={details.kind}
                pending={details.pending}
              />
            </div>
          </div>
          <p className="mt-4 text-h1">
            <TransactionAmount amount={details.amount} kind={details.kind} />
          </p>
          <dl className="mt-4 grid gap-x-6 sm:grid-cols-[max-content_1fr]">
            {details.fields.map((field) => (
              <div
                key={field.label}
                className="grid border-b border-line py-3 sm:col-span-2 sm:grid-cols-subgrid"
              >
                <dt className="text-small text-muted">{field.label}</dt>
                <dd className="break-words">{field.value}</dd>
              </div>
            ))}
          </dl>
          {details.postingNote ? (
            <p className="mt-3 text-small text-muted">{details.postingNote}</p>
          ) : null}
        </>
      );
    }
  }
}

export function TransactionDetailsCard({
  state,
}: {
  state: TransactionDetailsState;
}) {
  return (
    <Card>
      <section
        aria-label="Transaction details"
        aria-busy={state.status === "loading" || undefined}
      >
        <Body state={state} />
      </section>
    </Card>
  );
}
