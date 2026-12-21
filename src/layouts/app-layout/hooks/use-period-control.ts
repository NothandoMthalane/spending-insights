import { useQuery } from "@apollo/client/react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";

import { PeriodControlDocument } from "@/__generated__/graphql";
import {
  buildPeriodSearch,
  parsePeriodParams,
  type PeriodSelection,
} from "@/utils/period-params";

export function usePeriodControl() {
  const searchParams = useSearchParams();
  const pathname = usePathname() ?? "";
  const router = useRouter();
  const selection = parsePeriodParams(searchParams);

  const { data, previousData, loading, error, refetch } = useQuery(
    PeriodControlDocument,
    { variables: selection ? { period: selection } : {} },
  );

  // The URL is the state: pushing a new one re-renders with new variables, and
  // Back, refresh and shared links all land on the same period.
  const select = (next: PeriodSelection | null) => {
    router.push(`${pathname}${buildPeriodSearch(searchParams, next)}`, {
      scroll: false,
    });
  };

  return {
    selection,
    // Keeps the bar on screen while the next period loads, rather than
    // flashing back to the skeleton on every click.
    data: data ?? previousData,
    loading,
    error,
    retry: () => void refetch(),
    select,
  };
}
