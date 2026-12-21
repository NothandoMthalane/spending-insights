"use client";

import { CombinedGraphQLErrors } from "@apollo/client/errors";
import { Suspense } from "react";
import { Alert } from "@/design-system/ui/alert";
import { Card } from "@/design-system/ui/card";
import { Skeleton } from "@/design-system/ui/skeleton";
import { formatDateRange, formatMonth } from "@/utils/dates";
import { PeriodOptions, RANGE_LABELS } from "./components/period-options";
import { usePeriodControl } from "./hooks/use-period-control";
import { buildMonthOptions } from "./utils/month-options";

const isBadPeriod = (error: unknown) =>
  CombinedGraphQLErrors.is(error) &&
  error.errors.some((item) => item.extensions?.code === "BAD_USER_INPUT");

function PeriodControlSkeleton() {
  return (
    <Card className="flex flex-col gap-3" aria-busy="true">
      <span className="sr-only">Loading the period</span>
      <Skeleton className="h-7 w-40" />
      <Skeleton className="h-4 w-full max-w-md" />
      <Skeleton className="h-12 w-full" />
    </Card>
  );
}

function PeriodControlContent() {
  const { selection, data, error, retry, select } = usePeriodControl();

  if (error && isBadPeriod(error)) {
    return (
      <Card>
        <Alert
          title="There's no data for this period"
          onRetry={() => select(null)}
          retryLabel="Show the default period"
        >
          The link may be out of date, or the period is before your account
          opened.
        </Alert>
      </Card>
    );
  }

  if (error) {
    return (
      <Card>
        <Alert title="Couldn't load the period" onRetry={retry}>
          Check your connection and try again.
        </Alert>
      </Card>
    );
  }

  if (!data) return <PeriodControlSkeleton />;

  const { period, me } = data;
  // The server resolves the period; the UI only names what it was given.
  const title = period.month
    ? formatMonth(period.month)
    : selection && "range" in selection
      ? RANGE_LABELS[selection.range]
      : "Selected period";
  const dates = formatDateRange(period.range.from, period.range.to);
  const comparison = period.comparisonRange
    ? `, compared with ${formatDateRange(period.comparisonRange.from, period.comparisonRange.to)}`
    : ". No earlier data to compare";

  return (
    <Card className="flex flex-col gap-3">
      <div>
        <h2 className="text-h2 font-semibold">{title}</h2>
        <p className="text-small text-muted">
          {dates}
          {comparison}
        </p>
      </div>
      <PeriodOptions
        months={buildMonthOptions(me.account.availableRange)}
        selected={selection ?? (period.month ? { month: period.month } : null)}
        onSelect={select}
      />
    </Card>
  );
}

// Reading the URL's search params needs a Suspense boundary, or Next.js would
// render the whole page on the client.
export function PeriodControl() {
  return (
    <Suspense fallback={<PeriodControlSkeleton />}>
      <PeriodControlContent />
    </Suspense>
  );
}
