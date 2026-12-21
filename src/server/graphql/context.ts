import "server-only";
import { GraphQLError } from "graphql";
import { SESSION_COOKIE } from "@/server/auth/constants";
import { verifySession } from "@/server/auth/session";
import type { TransactionSource } from "@/server/transaction-source";

export type GraphQLContext = {
  customerId: string;
  source: TransactionSource;
  // Johannesburg calendar date (YYYY-MM-DD), fixed for the whole request.
  today: string;
};

export function buildUnauthenticatedError(): GraphQLError {
  return new GraphQLError("Not signed in", {
    extensions: { code: "UNAUTHENTICATED" },
  });
}

function readCookie(request: Request, name: string): string | undefined {
  const header = request.headers.get("cookie") ?? "";
  for (const pair of header.split(";")) {
    const [key, ...value] = pair.trim().split("=");
    if (key === name) return value.join("=");
  }
  return undefined;
}

// Every operation needs a signed-in customer, so the session is checked once
// here rather than in each resolver.
export async function readCustomerId(
  request: Request,
  now: Date,
): Promise<string> {
  const customerId = await verifySession(
    readCookie(request, SESSION_COOKIE),
    now,
  );
  if (!customerId) throw buildUnauthenticatedError();
  return customerId;
}
