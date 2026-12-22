import { Alert } from "@/design-system/ui/alert";
import { Card } from "@/design-system/ui/card";
import { Skeleton } from "@/design-system/ui/skeleton";
import { formatMoney } from "@/utils/money";

export type BalanceState =
  | { status: "loading" }
  | { status: "error"; onRetry: () => void }
  | {
      status: "ready";
      accountName: string;
      availableCents: number;
      currentCents: number;
    };

// The skeleton fills the same text line it stands in for (h-lh), so the
// header keeps its height when the numbers arrive.
const placeholder = (width: string) => (
  <Skeleton className={`h-lh desktop:ml-auto ${width}`} />
);

export function BalanceHeader({ state }: { state: BalanceState }) {
  const loading = state.status === "loading";
  const ready = state.status === "ready" ? state : null;

  return (
    <div className="grid gap-4 desktop:grid-cols-[1fr_auto] desktop:items-end">
      <div>
        <h1 className="text-h1">Overview</h1>
        <div className="text-muted">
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
        // Balances don't follow the period, so the labels say "now".
        <div aria-busy={loading || undefined}>
          {loading ? <p className="sr-only">Loading your balance</p> : null}
          <dl className="grid gap-0.5 desktop:text-right">
            <div>
              <dt className="text-small text-muted">Available balance now</dt>
              <dd className="text-amount">
                {ready
                  ? formatMoney(ready.availableCents)
                  : placeholder("w-52")}
              </dd>
            </div>
            <div className="flex gap-1 text-small text-muted desktop:justify-end">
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
