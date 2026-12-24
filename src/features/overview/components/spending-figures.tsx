import {
  ArrowDownLeft,
  ArrowUpRight,
  Calendar,
  type LucideIcon,
  Receipt,
} from "lucide-react";
import { Alert } from "@/design-system/ui/alert";
import { Card } from "@/design-system/ui/card";
import { CategoryIcon } from "@/design-system/ui/category-icon";
import { Skeleton } from "@/design-system/ui/skeleton";
import { cn } from "@/utils/cn";
import type { SpendingFigure, SpendingFiguresState } from "../types";
import { buildSpendingFigures } from "../utils/spending-figures";

const HEADING_ID = "spending-figures-heading";

const FIGURE_ICONS: { [label: string]: LucideIcon } = {
  "Money in": ArrowDownLeft,
  "Money out": ArrowUpRight,
  "Average per day": Calendar,
  Payments: Receipt,
};

function SpendingFiguresList({ figures }: { figures: SpendingFigure[] }) {
  return (
    <dl className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,9rem),1fr))] gap-3 desktop:gap-5">
      {figures.map((figure) => (
        <Card key={figure.label} className="relative desktop:pl-21.5">
          <dt className="flex flex-col items-start gap-2.5 text-small text-muted">
            <span className="desktop:absolute desktop:top-6 desktop:left-6">
              <CategoryIcon icon={FIGURE_ICONS[figure.label]} size="large" />
            </span>
            {figure.label}
          </dt>
          <dd
            className={cn(
              "mt-0.5 text-figure",
              figure.value && figure.income && "text-down",
            )}
          >
            {figure.value ?? <Skeleton className="h-lh w-24" />}
          </dd>
        </Card>
      ))}
    </dl>
  );
}

function Message({ state }: { state: SpendingFiguresState }) {
  if (state.status === "error") {
    return (
      <Alert title="Couldn't load your figures" onRetry={state.onRetry}>
        Check your connection and try again.
      </Alert>
    );
  }
  if (state.status === "bad-period") {
    return (
      <Alert tone="empty" title="No figures for this period">
        Choose another period above.
      </Alert>
    );
  }
  return (
    <Alert tone="empty" title="No money in or out in this period">
      Choose another period to see your figures.
    </Alert>
  );
}

export function SpendingFigures({ state }: { state: SpendingFiguresState }) {
  const loading = state.status === "loading";
  const busy = loading || (state.status === "ready" && state.refreshing);

  return (
    <section aria-labelledby={HEADING_ID} aria-busy={busy || undefined}>
      <h2 id={HEADING_ID} className="sr-only">
        Money in and out for this period
      </h2>
      {loading ? <p className="sr-only">Loading your figures</p> : null}
      {loading || state.status === "ready" ? (
        <SpendingFiguresList
          figures={
            state.status === "ready" ? state.figures : buildSpendingFigures()
          }
        />
      ) : (
        <Card>
          <Message state={state} />
        </Card>
      )}
    </section>
  );
}
