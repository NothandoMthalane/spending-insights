import { lazy, Suspense } from "react";
import { ChartColumn } from "lucide-react";
import { Alert } from "@/design-system/ui/alert";
import { Button } from "@/design-system/ui/button";
import { Card } from "@/design-system/ui/card";
import { CategoryIcon } from "@/design-system/ui/category-icon";
import { Skeleton } from "@/design-system/ui/skeleton";
import type { TrendState, TrendView } from "../types";
import { TrendTable } from "./trend-table";

const TrendChart = lazy(() => import("./trend-chart"));

const HEADING_ID = "spending-trend-heading";
const TABLE_ID = "spending-trend-table";
const PLOT_CLASS = "mt-3 h-56";

const FALLBACK_TITLE = "Spending trend";

function Body({ state, view }: { state: TrendState; view: TrendView }) {
  switch (state.status) {
    case "loading":
      return (
        <>
          <p className="sr-only">Loading your spending trend</p>
          <Skeleton className={PLOT_CLASS} />
        </>
      );
    case "error":
      return (
        <div className="mt-3">
          <Alert
            title="Couldn't load your spending trend"
            onRetry={state.onRetry}
          >
            Check your connection and try again.
          </Alert>
        </div>
      );
    case "bad-period":
      return (
        <div className="mt-3">
          <Alert tone="empty" title="No spending trend for this period">
            Choose another period above.
          </Alert>
        </div>
      );
    case "empty":
      return (
        <div className={`${PLOT_CLASS} grid place-items-center`}>
          <Alert tone="empty" centered title="No payments in this period">
            Choose another period to see your spending.
          </Alert>
        </div>
      );
    case "ready":
      return view === "table" ? (
        <TrendTable
          id={TABLE_ID}
          caption={state.title}
          column={state.column}
          rows={state.rows}
        />
      ) : (
        <div role="img" aria-label={state.summary} className={PLOT_CLASS}>
          <Suspense fallback={<Skeleton className="size-full" />}>
            <TrendChart rows={state.rows} />
          </Suspense>
        </div>
      );
  }
}

export function TrendCard({
  state,
  view,
  onToggleView,
}: {
  state: TrendState;
  view: TrendView;
  onToggleView: () => void;
}) {
  const loading = state.status === "loading";
  const busy = loading || (state.status === "ready" && state.refreshing);
  const title =
    state.status === "ready" || state.status === "empty"
      ? state.title
      : FALLBACK_TITLE;

  return (
    <Card>
      <section aria-labelledby={HEADING_ID} aria-busy={busy || undefined}>
        <div className="flex min-h-11 flex-wrap items-center justify-between gap-x-4">
          {loading ? (
            <>
              <h2 id={HEADING_ID} className="sr-only">
                {FALLBACK_TITLE}
              </h2>
              <Skeleton className="h-6 w-40" />
            </>
          ) : (
            <div className="flex items-center gap-3">
              <CategoryIcon icon={ChartColumn} />
              <h2 id={HEADING_ID} className="text-h2">
                {title}
              </h2>
            </div>
          )}
          {state.status === "ready" ? (
            <Button
              variant="link"
              onClick={onToggleView}
              aria-controls={view === "table" ? TABLE_ID : undefined}
            >
              {view === "table" ? "View as chart" : "View as table"}
            </Button>
          ) : null}
        </div>
        <Body state={state} view={view} />
      </section>
    </Card>
  );
}
