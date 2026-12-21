// @vitest-environment node
import { SignJWT } from "jose";
import { afterEach, expect, it, vi } from "vitest";

import { createSession, verifySession } from "../session";

const SECRET = "test-secret-test-secret-test-secret";

afterEach(() => vi.unstubAllEnvs());

it("round-trips the customer", async () => {
  vi.stubEnv("SESSION_SECRET", SECRET);

  const token = await createSession("sample");

  expect(await verifySession(token)).toBe("sample");
});

it("rejects a session after 8 hours", async () => {
  vi.stubEnv("SESSION_SECRET", SECRET);
  const start = new Date("2026-12-21T08:00:00Z");
  const token = await createSession("sample", start);

  expect(await verifySession(token, new Date("2026-12-21T15:59:00Z"))).toBe(
    "sample",
  );
  expect(
    await verifySession(token, new Date("2026-12-21T16:01:00Z")),
  ).toBeNull();
});

it("rejects an altered token", async () => {
  vi.stubEnv("SESSION_SECRET", SECRET);
  const token = await createSession("sample");
  const [header, , signature] = token.split(".");
  const payload = Buffer.from(JSON.stringify({ sub: "overdrawn" })).toString(
    "base64url",
  );

  expect(await verifySession(`${header}.${payload}.${signature}`)).toBeNull();
});

it("rejects a token signed with another secret", async () => {
  vi.stubEnv("SESSION_SECRET", SECRET);
  const forged = await new SignJWT({})
    .setProtectedHeader({ alg: "HS256" })
    .setSubject("sample")
    .setExpirationTime("8h")
    .sign(new TextEncoder().encode("another-secret-another-secret-xx"));

  expect(await verifySession(forged)).toBeNull();
});

it("rejects garbage and a missing token", async () => {
  vi.stubEnv("SESSION_SECRET", SECRET);

  expect(await verifySession("not-a-token")).toBeNull();
  expect(await verifySession(undefined)).toBeNull();
});

it("works without SESSION_SECRET and warns once", async () => {
  vi.stubEnv("SESSION_SECRET", "");
  const warn = vi.spyOn(console, "warn").mockImplementation(() => {});

  const token = await createSession("sample");
  await createSession("sample");

  expect(await verifySession(token)).toBe("sample");
  expect(warn).toHaveBeenCalledTimes(1);
  expect(warn.mock.calls[0][0]).not.toContain(token);
  warn.mockRestore();
});
