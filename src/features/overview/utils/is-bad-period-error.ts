import { CombinedGraphQLErrors } from "@apollo/client/errors";

export function isBadPeriodError(error: Error): boolean {
  return (
    CombinedGraphQLErrors.is(error) &&
    error.errors.some((item) => item.extensions?.code === "BAD_USER_INPUT")
  );
}
