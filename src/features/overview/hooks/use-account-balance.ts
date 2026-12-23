import { useQuery } from "@apollo/client/react";
import { AccountBalanceDocument } from "@/__generated__/graphql";
import type { BalanceResult } from "../types";

export function useAccountBalance(): BalanceResult {
  const { data, error, refetch } = useQuery(AccountBalanceDocument);
  return {
    account: data?.me.account,
    error,
    retry: () => void refetch().catch(() => {}),
  };
}
