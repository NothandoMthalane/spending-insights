import { useSearchParams } from "next/navigation";
import { parsePeriodParams } from "@/utils/period-params";

// No period in the URL leaves the variable out, so the server picks the
// default. Reading search params needs a Suspense boundary above the caller.
export function usePeriodVariables() {
  const selection = parsePeriodParams(useSearchParams());
  return selection ? { period: selection } : {};
}
