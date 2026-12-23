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

  const select = (next: PeriodSelection | null) => {
    router.push(`${pathname}${buildPeriodSearch(searchParams, next)}`, {
      scroll: false,
    });
  };

  return {
    selection,
    data: data ?? previousData,
    loading,
    error,
    retry: () => void refetch(),
    select,
  };
}
