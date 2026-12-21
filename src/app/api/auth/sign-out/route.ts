import { buildSessionCookie, isSecureRequest } from "@/server/auth/cookie";

export function POST(request: Request) {
  return new Response(null, {
    status: 303,
    headers: {
      Location: new URL("/sign-in", request.url).toString(),
      "Set-Cookie": buildSessionCookie("", isSecureRequest(request), 0),
    },
  });
}
