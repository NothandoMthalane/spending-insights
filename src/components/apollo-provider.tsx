"use client";

import { ApolloProvider as BaseApolloProvider } from "@apollo/client/react";
import { useState } from "react";

import { buildApolloClient } from "@/utils/apollo-client";

export function ApolloProvider({ children }: { children: React.ReactNode }) {
  const [client] = useState(() => buildApolloClient());

  return <BaseApolloProvider client={client}>{children}</BaseApolloProvider>;
}
