import type { BalanceResult, BalanceState } from "../types";

export function buildBalanceState({
  account,
  error,
  retry,
}: BalanceResult): BalanceState {
  if (error) return { status: "error", onRetry: retry };
  if (!account) return { status: "loading" };
  return {
    status: "ready",
    accountName: account.name,
    availableCents: account.availableBalance.amountCents,
    currentCents: account.currentBalance.amountCents,
  };
}
