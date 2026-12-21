# 10. Loading data in the browser

Status: Accepted (2026-12-21)

## Context

Each page shows several widgets, and each one loads and fails on its own, with its own retry. The data is per customer and comes from the GraphQL API at `/api/graphql`, which checks the session cookie on every request. The pages need typed results without anyone writing the types by hand. The same build runs on Vercel and in one Docker container, and CI checks it from a fresh clone.

## Options considered

- **Server-rendered shells, data loaded in the browser with Apollo Client (chosen):** each widget runs its own query, with its own loading, error and retry. The cost is a skeleton before the first numbers appear.
- **Apollo's Next.js App Router integration, with queries during the server render:** numbers arrive in the first HTML, but the server would have to call its own API with the customer's cookie, and a cache shared across requests could leak one customer's data into another's page. It is another dependency for a gain the spec doesn't ask for.
- **Server Components fetching the data:** no client library, but one slow or failing call holds up or breaks the page around it, and retrying one widget means a round trip for the route.
- **Types written by hand, or `any`:** no build step, but they drift from the schema without any warning.

## Decision

- **Client:** Apollo Client 4. `src/utils/apollo-client.ts` builds it with one `HttpLink` to the relative path `/api/graphql`, so the browser only calls its own origin and the cookie goes with each request. `src/components/apollo-provider.tsx` creates one client per mount and wraps the app in the root layout. `useQuery` doesn't fetch during a server render, so all requests come from the browser.
- **Cache:** `InMemoryCache` in the browser's memory only. Signing in and out are full page loads, so the cache never outlives a session.
- **Expired sessions:** an error link watches for `UNAUTHENTICATED` and does a full page load to `/sign-in?returnTo=<current page>`. Other errors, such as `BAD_USER_INPUT`, `INTERNAL` or a network failure, are left to the widget that asked, which shows its error state and retry.
- **Types:** GraphQL Codegen's client preset reads the schema from the SDL in `src/server/graphql/type-defs.ts`, not from a running server, because introspection is off in production. Each operation lives in its own `.graphql` file, and codegen writes typed documents to `src/__generated__/`. `Date` and `YearMonth` map to `string`, and `strictScalars` fails the build if a new scalar has no mapping. The preset's fragment masking is off, because Apollo Client has its own.
- **Generated files:** `src/__generated__/` is gitignored and never edited. `npm run codegen` writes it, and `dev`, `build`, `typecheck`, `test` and `test:coverage` run it first, so CI, Docker and a fresh clone always build from the current schema.

## Consequences

- A page shows skeletons until its queries return. Search engines see no numbers, which is fine for a signed-in dashboard.
- Changing the schema or an operation needs `npm run codegen` (or any script that runs it) before the types update. A query that doesn't match the schema fails codegen, so it fails CI.
- When the session expires, every widget's query fails at once and each one asks for the same redirect. The browser follows the first.
- Tests can swap in a fake `fetch` or use Apollo's `MockedProvider`, so they never need a server.
