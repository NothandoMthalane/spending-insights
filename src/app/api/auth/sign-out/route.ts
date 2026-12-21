import { buildSessionCookie, isSecureRequest } from "@/server/auth/cookie";

export function POST(request: Request) {
  return new Response(null, {
    status: 303,
    headers: {
      // Relative, so the browser keeps the host it used (see the guest route).
      Location: "/sign-in",
      "Set-Cookie": buildSessionCookie("", isSecureRequest(request), 0),
    },
  });
}
