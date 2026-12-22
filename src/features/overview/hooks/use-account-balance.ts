import { useQuery } from "@apollo/client/react";
import { AccountBalanceDocument } from "@/__generated__/graphql";

// Balances are as of now, so this query takes no period.
export function useAccountBalance() {
  const { data, error, refetch } = useQuery(AccountBalanceDocument);
  return {
    account: data?.me.account,
    error,
    // A failed retry shows through `error`, so the rejection is not rethrown.
    retry: () => void refetch().catch(() => {}),
  };
}
