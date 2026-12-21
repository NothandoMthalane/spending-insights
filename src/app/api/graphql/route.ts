import { createGraphQLServer } from "@/server/graphql/server";
import { createTransactionSource } from "@/server/transaction-source";

const server = createGraphQLServer({
  source: createTransactionSource(),
  devTools: process.env.NODE_ENV !== "production",
});

export function GET(request: Request) {
  return server.fetch(request);
}

export function POST(request: Request) {
  return server.fetch(request);
}
