import { gql } from "@apollo/client";
import { expect, it, vi } from "vitest";

import { buildApolloClient, GRAPHQL_ENDPOINT } from "../apollo-client";
import { buildSignInPath } from "../return-to";

const ME_QUERY = gql`
  query Me {
    me {
      id
    }
  }
`;

function respondWith(body: unknown) {
  return vi.fn<typeof fetch>(
    async () =>
      new Response(JSON.stringify(body), {
        headers: { "content-type": "application/json" },
      }),
  );
}

const errorWithCode = (code: string) => ({
  data: null,
  errors: [{ message: "Request failed", extensions: { code } }],
});

it("sends requests only to the app's own GraphQL endpoint", async () => {
  const fetch = respondWith({
    data: { me: { __typename: "Customer", id: "c1" } },
  });
  const client = buildApolloClient({ fetch, onUnauthenticated: vi.fn() });

  await client.query({ query: ME_QUERY });

  expect(GRAPHQL_ENDPOINT).toBe("/api/graphql");
  expect(fetch).toHaveBeenCalledTimes(1);
  expect(fetch.mock.calls[0][0]).toBe("/api/graphql");
});

it("asks for sign-in when the session is missing or expired", async () => {
  const onUnauthenticated = vi.fn();
  const client = buildApolloClient({
    fetch: respondWith(errorWithCode("UNAUTHENTICATED")),
    onUnauthenticated,
  });

  await expect(client.query({ query: ME_QUERY })).rejects.toThrow();

  expect(onUnauthenticated).toHaveBeenCalledTimes(1);
});

it.each(["BAD_USER_INPUT", "INTERNAL"])(
  "leaves a %s error to the widget that asked",
  async (code) => {
    const onUnauthenticated = vi.fn();
    const client = buildApolloClient({
      fetch: respondWith(errorWithCode(code)),
      onUnauthenticated,
    });

    await expect(client.query({ query: ME_QUERY })).rejects.toThrow();

    expect(onUnauthenticated).not.toHaveBeenCalled();
  },
);

it("leaves a network failure to the widget that asked", async () => {
  const onUnauthenticated = vi.fn();
  const fetch = vi.fn<typeof globalThis.fetch>(async () => {
    throw new TypeError("Failed to fetch");
  });
  const client = buildApolloClient({ fetch, onUnauthenticated });

  await expect(client.query({ query: ME_QUERY })).rejects.toThrow();

  expect(onUnauthenticated).not.toHaveBeenCalled();
});

it("builds a sign-in path that returns to the current page", () => {
  expect(buildSignInPath("/transactions?search=coffee&page=2")).toBe(
    "/sign-in?returnTo=%2Ftransactions%3Fsearch%3Dcoffee%26page%3D2",
  );
});

it("keeps the fields each query asked for on shared period and insights objects", () => {
  const { cache } = buildApolloClient();
  const categoriesQuery = gql`
    query Categories {
      period {
        month
      }
      spendingInsights {
        categories {
          paymentCount
        }
      }
    }
  `;
  const changesQuery = gql`
    query Changes {
      period {
        comparisonRange {
          from
        }
      }
      spendingInsights {
        biggestRises {
          changePercent
        }
      }
    }
  `;
  const categories = {
    period: { __typename: "ResolvedPeriod", month: "2026-12" },
    spendingInsights: {
      __typename: "SpendingInsights",
      categories: [{ __typename: "CategorySpending", paymentCount: 3 }],
    },
  };

  cache.writeQuery({ query: categoriesQuery, data: categories });
  cache.writeQuery({
    query: changesQuery,
    data: {
      period: {
        __typename: "ResolvedPeriod",
        comparisonRange: { __typename: "DateRange", from: "2026-11-01" },
      },
      spendingInsights: {
        __typename: "SpendingInsights",
        biggestRises: [{ __typename: "CategoryChange", changePercent: 12 }],
      },
    },
  });

  expect(cache.readQuery({ query: categoriesQuery })).toEqual(categories);
});
