import "server-only";
import { maxDepthPlugin } from "@escape.tech/graphql-armor-max-depth";
import { JSONLogWriter, Logger } from "@graphql-hive/logger";
import { GraphQLError, NoSchemaIntrospectionCustomRule } from "graphql";
import { createSchema, createYoga, type Plugin } from "graphql-yoga";
import type { TransactionSource } from "@/server/transaction-source";
import { toJohannesburgDate } from "@/utils/dates";
import { readCustomerId, type GraphQLContext } from "./context";
import { resolvers } from "./resolvers";
import { typeDefs } from "./type-defs";

// The deepest planned query, transactions → edges → node → category → name,
// is five levels.
const MAX_DEPTH = 6;

export const GRAPHQL_ENDPOINT = "/api/graphql";

type ServerOptions = {
  source: TransactionSource;
  now?: () => Date;
  logger?: Logger;
  maxDepth?: number;
  // Introspection and GraphiQL, both off in production.
  devTools?: boolean;
};

// True for errors we raised on purpose (UNAUTHENTICATED, BAD_USER_INPUT) and
// for graphql-js validation errors. Anything else came from a bug or a failing
// dependency.
function isIntendedError(error: unknown): boolean {
  if (!(error instanceof GraphQLError)) return false;
  return error.originalError == null || isIntendedError(error.originalError);
}

const disableIntrospection: Plugin = {
  onValidate({ addValidationRule }) {
    addValidationRule(NoSchemaIntrospectionCustomRule);
  },
};

const noStore: Plugin = {
  onResponse({ response }) {
    response.headers.set("Cache-Control", "no-store");
  },
};

export function createGraphQLServer({
  source,
  now = () => new Date(),
  logger = new Logger({ writers: [new JSONLogWriter()] }),
  devTools = false,
  maxDepth = MAX_DEPTH,
}: ServerOptions) {
  return createYoga<object, GraphQLContext>({
    schema: createSchema<GraphQLContext>({ typeDefs, resolvers }),
    graphqlEndpoint: GRAPHQL_ENDPOINT,
    logging: logger,
    graphiql: devTools,
    landingPage: false,
    // The browser only calls its own origin, so no cross-origin access.
    cors: false,
    maskedErrors: {
      // Yoga logs the original error before returning this one. The message
      // and stack never reach the client, in any environment.
      maskError: (error, message) => {
        if (isIntendedError(error)) return error as GraphQLError;
        return new GraphQLError(message, {
          path: error instanceof GraphQLError ? error.path : undefined,
          extensions: { code: "INTERNAL" },
        });
      },
    },
    context: async ({ request }) => {
      const date = now();
      return {
        customerId: await readCustomerId(request, date),
        source,
        today: toJohannesburgDate(date),
      };
    },
    plugins: [
      maxDepthPlugin({ n: maxDepth }),
      ...(devTools ? [] : [disableIntrospection]),
      noStore,
    ],
  });
}
