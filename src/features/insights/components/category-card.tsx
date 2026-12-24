import { ChartPie } from "lucide-react";
import { Alert } from "@/design-system/ui/alert";
import { Button } from "@/design-system/ui/button";
import { Card } from "@/design-system/ui/card";
import { CategoryIcon } from "@/design-system/ui/category-icon";
import { Skeleton } from "@/design-system/ui/skeleton";
import type { CategoryState, CategoryView } from "../types";
import { CategoryList } from "./category-list";
import { CategoryTable } from "./category-table";

const HEADING_ID = "category-spending-heading";
const TABLE_ID = "category-spending-table";

function Body({ state, view }: { state: CategoryState; view: CategoryView }) {
  switch (state.status) {
    case "loading":
      return (
        <>
          <p className="sr-only">Loading your spending by category</p>
          <Skeleton className="mt-3 h-56" />
        </>
      );
    case "error":
      return (
        <div className="mt-3">
          <Alert
            title="Couldn't load your spending by category"
            onRetry={state.onRetry}
          >
            Check your connection and try again.
          </Alert>
        </div>
      );
    case "bad-period":
      return (
        <div className="mt-3">
          <Alert tone="empty" title="No spending for this period">
            Choose another period above.
          </Alert>
        </div>
      );
    case "empty":
      return (
        <div className="mt-3">
          <Alert tone="empty" centered title="No payments in this period">
            Choose another period to see where your money went.
          </Alert>
        </div>
      );
    case "ready":
      return view === "table" ? (
        <CategoryTable id={TABLE_ID} rows={state.rows} />
      ) : (
        <CategoryList rows={state.rows} />
      );
  }
}

export function CategoryCard({
  state,
  view,
  onToggleView,
}: {
  state: CategoryState;
  view: CategoryView;
  onToggleView: () => void;
}) {
  const busy =
    state.status === "loading" ||
    (state.status === "ready" && state.refreshing);

  return (
    <Card>
      <section aria-labelledby={HEADING_ID} aria-busy={busy || undefined}>
        <div className="flex min-h-11 flex-wrap items-center justify-between gap-x-4">
          <div className="flex items-start gap-3">
            <CategoryIcon icon={ChartPie} />
            <div>
              <h2 id={HEADING_ID} className="text-h2">
                Spending by category
              </h2>
              {state.status === "ready" ? (
                <p className="text-small text-muted">{state.summary}</p>
              ) : null}
            </div>
          </div>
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
