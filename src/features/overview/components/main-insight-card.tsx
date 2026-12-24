import {
  ChartPie,
  ChevronRight,
  Equal,
  TrendingDown,
  TrendingUp,
} from "lucide-react";
import Link from "next/link";
import type { ChangeDirection } from "@/__generated__/graphql";
import { Alert } from "@/design-system/ui/alert";
import { buttonVariants } from "@/design-system/ui/button";
import { Card } from "@/design-system/ui/card";
import { Skeleton } from "@/design-system/ui/skeleton";
import { cn } from "@/utils/cn";
import type { MainInsightState } from "../types";

function DirectionIcon({ direction }: { direction: ChangeDirection | null }) {
  const className = "size-5";
  if (direction === "UP") {
    return (
      <TrendingUp aria-hidden="true" className={cn(className, "text-up")} />
    );
  }
  if (direction === "DOWN") {
    return (
      <TrendingDown aria-hidden="true" className={cn(className, "text-down")} />
    );
  }
  if (direction === "SAME") {
    return <Equal aria-hidden="true" className={cn(className, "text-muted")} />;
  }
  return (
    <ChartPie aria-hidden="true" className={cn(className, "text-primary")} />
  );
}

function Body({ state }: { state: MainInsightState }) {
  if (state.status === "loading") {
    return (
      <div className="grid grid-cols-1 gap-3 desktop:grid-cols-[1fr_auto] desktop:items-center">
        <p className="sr-only">Loading your main insight</p>
        <div className="flex flex-col gap-2">
          <Skeleton className="h-lh w-full max-w-md" />
          <Skeleton className="h-lh w-48" />
        </div>
        <Skeleton className="h-11 w-30" />
      </div>
    );
  }
  if (state.status === "error") {
    return (
      <Alert
        title="We couldn't compare with the last period"
        onRetry={state.onRetry}
      >
        Your balance and this period&apos;s figures are still up to date.
      </Alert>
    );
  }
  if (state.status === "bad-period") {
    return (
      <Alert tone="empty" title="No insight for this period">
        Choose another period above.
      </Alert>
    );
  }
  if (state.status === "empty") {
    return (
      <Alert tone="empty" centered title="No spending in this period">
        Once you pay with this account, we&apos;ll show what changed and where
        your money went.
      </Alert>
    );
  }
  return (
    <div className="grid gap-3 desktop:grid-cols-[1fr_auto] desktop:items-center">
      <div className="flex gap-3.5">
        <span className="grid size-11 flex-none place-items-center rounded-full bg-card">
          <DirectionIcon direction={state.direction} />
        </span>
        <div>
          <h2 className="text-h2">{state.headline}</h2>
          {state.detail ? (
            <p className="mt-1 text-muted">{state.detail}</p>
          ) : null}
        </div>
      </div>
      <Link
        href={state.href}
        className={cn(
          buttonVariants({ variant: "outline" }),
          "border-primary bg-transparent text-primary",
        )}
      >
        See why
        <ChevronRight aria-hidden="true" className="size-4" />
      </Link>
    </div>
  );
}

export function MainInsightCard({ state }: { state: MainInsightState }) {
  const busy =
    state.status === "loading" ||
    (state.status === "ready" && state.refreshing);

  return (
    <Card className="bg-tint shadow-none">
      <section aria-label="Main insight" aria-busy={busy || undefined}>
        <Body state={state} />
      </section>
    </Card>
  );
}
