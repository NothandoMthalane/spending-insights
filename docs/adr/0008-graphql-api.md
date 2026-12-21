# 8. GraphQL API

Status: Accepted (2026-12-21)

## Context

The pages need one typed API for the customer, categories, periods and, later, spending and transactions. Different widgets need different fields from the same data, and each widget loads and fails on its own. The API runs inside the Next.js app, on Vercel and in a single Docker container, and only the app's own pages call it.

## Options considered

- **GraphQL Yoga in a route handler, schema first (chosen):** one endpoint, `/api/graphql`, and each widget asks for only the fields it shows. The schema is plain SDL, so types for the client can be generated from it. Yoga runs on the Fetch API, so it fits a route handler with no custom server.
- **REST route handlers:** simpler, but every widget would need its own endpoint or would over-fetch, and the types would be written by hand on both sides.
- **Server Actions or Server Components fetching directly:** fewer moving parts, but there would be no contract between the pages and the data, and per-widget loading, errors and retries would be harder to give each widget.
- **Apollo Server:** works, but needs an adapter for route handlers. Yoga is Fetch-native and smaller.

## Decision

- `src/server/graphql/` holds the schema (`type-defs.ts`), scalars, resolvers, the session check (`context.ts`) and `createGraphQLServer` (`server.ts`). `src/app/api/graphql/route.ts` only creates the server with the real transaction source and handles `GET` and `POST`.
- Resolvers stay thin. They call the `TransactionSource` and the rules in `server/spending/`, and only map fields, for example cents to `Money`.
- **Sessions:** the context verifies the session cookie on every request. A missing, altered or expired token, or a customer who no longer exists, returns `UNAUTHENTICATED`. `proxy.ts` skips `/api/graphql`, so the client gets that error instead of a redirect to an HTML page.
- **Errors:** the app's own errors use one of three values of `extensions.code`. A query that isn't valid GraphQL keeps Yoga's `GRAPHQL_VALIDATION_FAILED`. `UNAUTHENTICATED` for sessions, `BAD_USER_INPUT` for malformed dates and months, invalid periods (such as a range that ends before it starts) and periods with no data, and `INTERNAL` for everything else. An internal error returns only "Unexpected error.", in every environment. The original is logged.
- **Scalars:** `Date` (`YYYY-MM-DD`, a Johannesburg calendar date) and `YearMonth` (`YYYY-MM`) reject malformed values with `BAD_USER_INPUT` before any resolver runs. They are not timestamps, so there is no time zone to get wrong.
- **Logs:** Yoga's logger writes one JSON line per event, each with a request ID (also sent back as `x-request-id`). Logs record the operation, status and duration, never variables, results, customer IDs or tokens.
- **Limits:** queries deeper than 6 levels are rejected (`@escape.tech/graphql-armor-max-depth`). The deepest planned query is 5. Introspection and GraphiQL are on only outside production.
- **HTTP:** responses are `Cache-Control: no-store`, because they are per customer. CORS is off, because the browser only calls its own origin. With `SameSite=Lax` cookies and no mutations, cross-site requests can't read or change data.
- `graphql` is pinned to v16, so Yoga and the depth-limit plugin share one copy. graphql-js refuses to mix two.

## Consequences

- Every operation needs a session, including `categories`, which isn't per customer. The app has no signed-out pages that need data, so this keeps the check in one place.
- Adding a query means changing the SDL, a resolver and, once codegen is set up, regenerating the client types.
- Depth limits don't bound cost on their own. Lists are bounded by paging (at most 100 transactions a page).
- In tests, Vitest loads graphql's ESM build for our code while Node gives Yoga the CommonJS one. The Vitest config points both at the CommonJS build.
