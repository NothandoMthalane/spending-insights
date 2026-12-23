import { Alert } from "@/design-system/ui/alert";
import { Card } from "@/design-system/ui/card";
import { Skeleton } from "@/design-system/ui/skeleton";
import { cn } from "@/utils/cn";
import type { Figure, FiguresState } from "../types";
import { buildFigures } from "../utils/figures";

const HEADING_ID = "spending-figures-heading";

function FiguresList({ figures }: { figures: Figure[] }) {
  return (
    <dl className="grid grid-cols-2 gap-3 desktop:grid-cols-4 desktop:gap-5">
      {figures.map((figure) => (
        <Card key={figure.label}>
          <dt className="text-small text-muted">{figure.label}</dt>
          {/* The skeleton fills the value's own line, so nothing moves. */}
          <dd
            className={cn(
              "mt-0.5 text-h2",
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

function Message({ state }: { state: FiguresState }) {
  if (state.status === "error") {
    return (
      <Alert title="Couldn't load your figures" onRetry={state.onRetry}>
        Check your connection and try again.
      </Alert>
    );
  }
  if (state.status === "bad-period") {
    // The period control above offers the reset, so this doesn't repeat it.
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

export function SpendingFigures({ state }: { state: FiguresState }) {
  const loading = state.status === "loading";
  const busy = loading || (state.status === "ready" && state.refreshing);

  return (
    <section aria-labelledby={HEADING_ID} aria-busy={busy || undefined}>
      <h2 id={HEADING_ID} className="sr-only">
        Money in and out for this period
      </h2>
      {loading ? <p className="sr-only">Loading your figures</p> : null}
      {loading || state.status === "ready" ? (
        <FiguresList
          figures={state.status === "ready" ? state.figures : buildFigures()}
        />
      ) : (
        <Card>
          <Message state={state} />
        </Card>
      )}
    </section>
  );
}
