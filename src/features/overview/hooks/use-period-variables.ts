import { useSearchParams } from "next/navigation";
import { parsePeriodParams } from "@/utils/period-params";

export function usePeriodVariables() {
  const selection = parsePeriodParams(useSearchParams());
  return selection ? { period: selection } : {};
}
