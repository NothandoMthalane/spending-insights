import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE } from "@/server/auth/constants";

// Only checks that a cookie exists. The GraphQL context verifies it, so the
// secret never has to be available here.
export function proxy(request: NextRequest) {
  if (request.cookies.has(SESSION_COOKIE)) return NextResponse.next();

  const { pathname, search } = request.nextUrl;
  const url = new URL("/sign-in", request.url);
  url.searchParams.set("returnTo", `${pathname}${search}`);
  return NextResponse.redirect(url);
}

export const config = {
  // The GraphQL endpoint answers UNAUTHENTICATED itself rather than redirecting,
  // so the client gets an error it can act on instead of a sign-in page.
  matcher: [
    "/((?!sign-in|api/auth|api/health|api/graphql|_next|favicon.ico).*)",
  ],
};
