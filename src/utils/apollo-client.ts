import { ApolloClient, HttpLink, InMemoryCache } from "@apollo/client";
import { CombinedGraphQLErrors } from "@apollo/client/errors";
import { ApolloLink } from "@apollo/client/link";
import { ErrorLink } from "@apollo/client/link/error";

import { buildSignInPath } from "./return-to";

// A relative path, so the browser only ever calls its own origin.
export const GRAPHQL_ENDPOINT = "/api/graphql";

type ApolloClientOptions = {
  fetch?: typeof globalThis.fetch;
  onUnauthenticated?: () => void;
};

// A full page load rather than a client-side route change, so the in-memory
// cache is dropped along with the expired session.
function redirectToSignIn() {
  const { pathname, search } = window.location;
  window.location.assign(buildSignInPath(`${pathname}${search}`));
}

export function buildApolloClient({
  fetch,
  onUnauthenticated = redirectToSignIn,
}: ApolloClientOptions = {}) {
  const errorLink = new ErrorLink(({ error }) => {
    const isUnauthenticated =
      CombinedGraphQLErrors.is(error) &&
      error.errors.some(
        (graphQLError) => graphQLError.extensions?.code === "UNAUTHENTICATED",
      );

    if (isUnauthenticated) onUnauthenticated();
  });

  return new ApolloClient({
    link: ApolloLink.from([
      errorLink,
      new HttpLink({ uri: GRAPHQL_ENDPOINT, fetch }),
    ]),
    cache: new InMemoryCache({
      typePolicies: {
        ResolvedPeriod: { merge: true },
        SpendingInsights: { merge: true },
      },
    }),
  });
}
