import "server-only";
import { randomBytes } from "node:crypto";
import { SignJWT, jwtVerify } from "jose";
import { SESSION_MAX_AGE_SECONDS } from "./constants";

let generatedSecret: Uint8Array | undefined;

// Without SESSION_SECRET the app still runs, but sessions end whenever the
// server restarts.
function getSecret(): Uint8Array {
  const configured = process.env.SESSION_SECRET;
  if (configured) return new TextEncoder().encode(configured);

  if (!generatedSecret) {
    generatedSecret = randomBytes(32);
    console.warn(
      "SESSION_SECRET is not set. Using a temporary secret: sessions end when the server restarts. Set SESSION_SECRET in production.",
    );
  }
  return generatedSecret;
}

export async function createSession(
  customerId: string,
  now: Date = new Date(),
): Promise<string> {
  const issuedAt = Math.floor(now.getTime() / 1000);

  return new SignJWT({})
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(customerId)
    .setIssuedAt(issuedAt)
    .setExpirationTime(issuedAt + SESSION_MAX_AGE_SECONDS)
    .sign(getSecret());
}

// Returns the customer ID, or null for anything missing, altered or expired.
export async function verifySession(
  token: string | undefined,
  now: Date = new Date(),
): Promise<string | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, getSecret(), {
      algorithms: ["HS256"],
      currentDate: now,
    });
    return typeof payload.sub === "string" ? payload.sub : null;
  } catch {
    return null;
  }
}
