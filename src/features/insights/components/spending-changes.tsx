import { TrendingDown, TrendingUp } from "lucide-react";
import { Alert } from "@/design-system/ui/alert";
import { Card } from "@/design-system/ui/card";
import { CategoryIcon } from "@/design-system/ui/category-icon";
import { Skeleton } from "@/design-system/ui/skeleton";
import type { ChangeRow, SpendingChangesState } from "../types";
import { ChangeList } from "./change-list";

const RISES_HEADING_ID = "biggest-rises-heading";
const FALLS_HEADING_ID = "biggest-falls-heading";
const CHANGES_HEADING_ID = "spending-changes-heading";

function ChangeCard({
  headingId,
  title,
  comparedWith,
  rows,
  direction,
  busy,
}: {
  headingId: string;
  title: string;
  comparedWith: string;
  rows: ChangeRow[];
  direction: "up" | "down";
  busy: boolean;
}) {
  return (
    <Card>
      <section aria-labelledby={headingId} aria-busy={busy || undefined}>
        <div className="flex items-center gap-3">
          <CategoryIcon icon={direction === "up" ? TrendingUp : TrendingDown} />
          <h2 id={headingId} className="text-h2">
            {title}
          </h2>
        </div>
        <p className="text-small text-muted">{comparedWith}</p>
        <ChangeList rows={rows} direction={direction} />
      </section>
    </Card>
  );
}

function LoadingCard({
  headingId,
  title,
}: {
  headingId: string;
  title: string;
}) {
  return (
    <Card>
      <section aria-labelledby={headingId} aria-busy>
        <h2 id={headingId} className="text-h2">
          {title}
        </h2>
        <p className="sr-only">Loading what changed</p>
        <Skeleton className="mt-3 h-40" />
      </section>
    </Card>
  );
}

function Message({ state }: { state: SpendingChangesState }) {
  switch (state.status) {
    case "error":
      return (
        <Alert
          title="We couldn't compare with the last period"
          onRetry={state.onRetry}
        >
          Your spending by category below is still up to date.
        </Alert>
      );
    case "bad-period":
      return (
        <Alert tone="empty" title="No changes for this period">
          Choose another period above.
        </Alert>
      );
    default:
      return (
        <Alert tone="info" title="Nothing to compare with">
          There&apos;s no earlier spending to compare this period with.
        </Alert>
      );
  }
}

export function SpendingChanges({ state }: { state: SpendingChangesState }) {
  if (state.status === "loading") {
    return (
      <div className="grid gap-4 desktop:grid-cols-2 desktop:gap-5">
        <LoadingCard headingId={RISES_HEADING_ID} title="Biggest rises" />
        <LoadingCard headingId={FALLS_HEADING_ID} title="Biggest falls" />
      </div>
    );
  }

  if (state.status === "ready") {
    return (
      <div className="grid gap-4 desktop:grid-cols-2 desktop:gap-5">
        <ChangeCard
          headingId={RISES_HEADING_ID}
          title="Biggest rises"
          comparedWith={state.comparedWith}
          rows={state.rises}
          direction="up"
          busy={state.refreshing}
        />
        <ChangeCard
          headingId={FALLS_HEADING_ID}
          title="Biggest falls"
          comparedWith={state.comparedWith}
          rows={state.falls}
          direction="down"
          busy={state.refreshing}
        />
      </div>
    );
  }

  return (
    <Card>
      <section aria-labelledby={CHANGES_HEADING_ID}>
        <h2 id={CHANGES_HEADING_ID} className="text-h2">
          Biggest rises and falls
        </h2>
        <div className="mt-3">
          <Message state={state} />
        </div>
      </section>
    </Card>
  );
}
