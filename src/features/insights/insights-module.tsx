"use client";

import { useQuery } from "@apollo/client/react";
import { useSearchParams } from "next/navigation";
import { Suspense, useState, type ReactNode } from "react";
import {
  CategorySpendingDocument,
  SpendingChangesDocument,
} from "@/__generated__/graphql";
import { parsePeriodParams } from "@/utils/period-params";
import { CategoryCard } from "./components/category-card";
import { SpendingChanges } from "./components/spending-changes";
import type { CategoryView } from "./types";
import { buildCategoryState } from "./utils/categories";
import { buildSpendingChangesState } from "./utils/spending-changes";

function PeriodSections({
  view,
  onToggleView,
}: {
  view: CategoryView;
  onToggleView: () => void;
}) {
  const period = parsePeriodParams(useSearchParams());
  const variables = period ? { period } : {};
  const changesQuery = useQuery(SpendingChangesDocument, { variables });
  const categoriesQuery = useQuery(CategorySpendingDocument, { variables });

  const changes = buildSpendingChangesState({
    changes: changesQuery.data ?? changesQuery.previousData,
    period,
    refreshing: changesQuery.loading,
    error: changesQuery.error,
    retry: () => void changesQuery.refetch().catch(() => {}),
  });
  const categories = buildCategoryState({
    categories: (categoriesQuery.data ?? categoriesQuery.previousData)
      ?.spendingInsights.categories,
    period,
    refreshing: categoriesQuery.loading,
    error: categoriesQuery.error,
    retry: () => void categoriesQuery.refetch().catch(() => {}),
  });

  return (
    <>
      <SpendingChanges state={changes} />
      <CategoryCard
        state={categories}
        view={view}
        onToggleView={onToggleView}
      />
    </>
  );
}

export function InsightsModule({
  periodControl,
}: {
  periodControl: ReactNode;
}) {
  const [view, setView] = useState<CategoryView>("list");
  const toggleView = () => setView(view === "list" ? "table" : "list");

  return (
    <div className="flex flex-col gap-4 desktop:gap-5">
      <header>
        <h1 className="text-h1">Insights</h1>
        <p className="text-muted">What changed, and where your money went</p>
      </header>
      {periodControl}
      <Suspense
        fallback={
          <>
            <SpendingChanges state={{ status: "loading" }} />
            <CategoryCard
              state={{ status: "loading" }}
              view={view}
              onToggleView={toggleView}
            />
          </>
        }
      >
        <PeriodSections view={view} onToggleView={toggleView} />
      </Suspense>
    </div>
  );
}
