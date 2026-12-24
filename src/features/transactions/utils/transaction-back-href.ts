import { sanitizeReturnTo } from "@/utils/return-to";

export const TRANSACTIONS_PATH = "/transactions";

export function buildDetailsHref(id: string, listSearch: string): string {
  const path = `${TRANSACTIONS_PATH}/${id}`;
  if (!listSearch) return path;
  return `${path}?${new URLSearchParams({ from: `${TRANSACTIONS_PATH}?${listSearch}` })}`;
}

export function buildBackHref(from: string | null): string {
  if (
    from !== null &&
    /^\/transactions(\?|$)/.test(from) &&
    sanitizeReturnTo(from) === from
  ) {
    return from;
  }
  return TRANSACTIONS_PATH;
}
