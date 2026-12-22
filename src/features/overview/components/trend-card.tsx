import { lazy, Suspense } from "react";
import type { Granularity } from "@/__generated__/graphql";
import { Alert } from "@/design-system/ui/alert";
import { Button } from "@/design-system/ui/button";
import { Card } from "@/design-system/ui/card";
import { Skeleton } from "@/design-system/ui/skeleton";
import { TREND_TITLES, type TrendRow } from "../utils/trend";
import { TrendTable } from "./trend-table";

// Recharts is the heaviest thing on the page, so it loads in its own chunk
// once there is data to draw.
const TrendChart = lazy(() => import("./trend-chart"));

export type TrendView = "chart" | "table";

export type TrendState =
  | { status: "loading" }
  | { status: "error"; onRetry: () => void }
  | { status: "bad-period" }
  | { status: "empty"; granularity: Granularity }
  | {
      status: "ready";
      granularity: Granularity;
      rows: TrendRow[];
      summary: string;
      refreshing: boolean;
    };

const HEADING_ID = "spending-trend-heading";
const TABLE_ID = "spending-trend-table";
// The chart, its skeletons and the empty state share one height, so the card
// doesn't move as it loads.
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
      // The period control above offers the reset, so this doesn't repeat it.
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
          caption={TREND_TITLES[state.granularity]}
          granularity={state.granularity}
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
    "granularity" in state ? TREND_TITLES[state.granularity] : FALLBACK_TITLE;

  return (
    <Card>
      <section aria-labelledby={HEADING_ID} aria-busy={busy || undefined}>
        {/* Always as tall as the toggle button, so the row never changes height. */}
        <div className="flex min-h-11 flex-wrap items-center justify-between gap-x-4">
          {loading ? (
            <>
              <h2 id={HEADING_ID} className="sr-only">
                {FALLBACK_TITLE}
              </h2>
              <Skeleton className="h-6 w-40" />
            </>
          ) : (
            <h2 id={HEADING_ID} className="text-h2">
              {title}
            </h2>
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
