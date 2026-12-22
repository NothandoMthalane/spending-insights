import { CombinedGraphQLErrors } from "@apollo/client/errors";

// The server answers BAD_USER_INPUT when the period in the URL is outside the
// account's data. Retrying can't fix that; choosing another period can.
export function isBadPeriodError(error: unknown): boolean {
  return (
    CombinedGraphQLErrors.is(error) &&
    error.errors.some((item) => item.extensions?.code === "BAD_USER_INPUT")
  );
}
