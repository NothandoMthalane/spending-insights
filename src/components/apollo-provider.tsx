"use client";

import { ApolloProvider as BaseApolloProvider } from "@apollo/client/react";
import { useState } from "react";

import { buildApolloClient } from "@/utils/apollo-client";

// One client per mount, never per module: on the server each request renders
// its own, so no cache is shared between customers. Queries only run in the
// browser, because useQuery doesn't fetch during a server render.
export function ApolloProvider({ children }: { children: React.ReactNode }) {
  const [client] = useState(() => buildApolloClient());

  return <BaseApolloProvider client={client}>{children}</BaseApolloProvider>;
}
