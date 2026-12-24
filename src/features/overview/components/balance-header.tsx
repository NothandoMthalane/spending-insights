import { Alert } from "@/design-system/ui/alert";
import { Card } from "@/design-system/ui/card";
import { Skeleton } from "@/design-system/ui/skeleton";
import { formatMoney } from "@/utils/money";
import type { BalanceState } from "../types";

const placeholder = (width: string) => (
  <Skeleton className={`h-lh desktop:ml-auto ${width}`} />
);

export function BalanceHeader({ state }: { state: BalanceState }) {
  const loading = state.status === "loading";
  const ready = state.status === "ready" ? state : null;

  return (
    <div className="grid gap-4 desktop:grid-cols-[1fr_auto] desktop:items-end">
      <div className="flex flex-col gap-1">
        <h1 className="text-h1">Overview</h1>
        <p className="max-w-prose">
          See where your money goes: your balance, the money in and out for the
          period you choose, the biggest change in your spending and how it
          moved over time.
        </p>
        <div className="text-small text-muted">
          {ready ? ready.accountName : null}
          {loading ? <Skeleton className="h-lh w-32" /> : null}
        </div>
      </div>

      {state.status === "error" ? (
        <Card>
          <Alert title="Couldn't load your balance" onRetry={state.onRetry}>
            Your figures for the period below may still load.
          </Alert>
        </Card>
      ) : (
        <div aria-busy={loading || undefined}>
          {loading ? <p className="sr-only">Loading your balance</p> : null}
          <dl className="grid gap-0.5 desktop:text-right">
            <div>
              <dt className="text-small text-muted">Available balance now</dt>
              <dd className="text-amount">
                {ready
                  ? formatMoney(ready.availableCents)
                  : placeholder("w-full max-w-52")}
              </dd>
            </div>
            <div className="flex flex-wrap gap-x-1 text-small text-muted desktop:justify-end">
              <dt>Current balance now</dt>
              <dd>
                {ready ? formatMoney(ready.currentCents) : placeholder("w-24")}
              </dd>
            </div>
          </dl>
        </div>
      )}
    </div>
  );
}
