import { SESSION_COOKIE, SESSION_MAX_AGE_SECONDS } from "./constants";

// Secure only when the request came over HTTPS: Safari can refuse Secure
// cookies on plain http://localhost, which would break the Docker demo.
export function isSecureRequest(request: Request): boolean {
  const forwarded = request.headers.get("x-forwarded-proto");
  if (forwarded) return forwarded.split(",")[0].trim() === "https";
  return new URL(request.url).protocol === "https:";
}

export function buildSessionCookie(
  token: string,
  secure: boolean,
  maxAge: number = SESSION_MAX_AGE_SECONDS,
): string {
  return [
    `${SESSION_COOKIE}=${token}`,
    "Path=/",
    "HttpOnly",
    "SameSite=Lax",
    `Max-Age=${maxAge}`,
    ...(secure ? ["Secure"] : []),
  ].join("; ");
}
