"use client";

import { useQuery } from "@apollo/client/react";
import { useSearchParams } from "next/navigation";
import { Suspense, useState, type ReactNode } from "react";
import { CategorySpendingDocument } from "@/__generated__/graphql";
import { parsePeriodParams } from "@/utils/period-params";
import { CategoryCard } from "./components/category-card";
import type { CategoryView } from "./types";
import { buildCategoryState } from "./utils/categories";

function PeriodSections({
  view,
  onToggleView,
}: {
  view: CategoryView;
  onToggleView: () => void;
}) {
  const period = parsePeriodParams(useSearchParams());
  const { data, previousData, loading, error, refetch } = useQuery(
    CategorySpendingDocument,
    { variables: period ? { period } : {} },
  );
  const categories = buildCategoryState({
    categories: (data ?? previousData)?.spendingInsights.categories,
    period,
    refreshing: loading,
    error,
    retry: () => void refetch().catch(() => {}),
  });

  return (
    <CategoryCard state={categories} view={view} onToggleView={onToggleView} />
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
          <CategoryCard
            state={{ status: "loading" }}
            view={view}
            onToggleView={toggleView}
          />
        }
      >
        <PeriodSections view={view} onToggleView={toggleView} />
      </Suspense>
    </div>
  );
}
