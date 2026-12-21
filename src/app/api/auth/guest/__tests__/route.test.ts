// @vitest-environment node
import { expect, it, vi } from "vitest";

import { verifySession } from "@/server/auth/session";
import { POST } from "../route";

const SAMPLE = "cus_7Kq2mX9pLt";
const OVERDRAWN = "cus_Wy5cN7rBhe";

vi.stubEnv("SESSION_SECRET", "test-secret-test-secret-test-secret");

function post(fields: Record<string, string>, url = "http://localhost:3000") {
  const body = new URLSearchParams(fields);
  return POST(new Request(`${url}/api/auth/guest`, { method: "POST", body }));
}

const cookieOf = (response: Response) => response.headers.get("set-cookie")!;
const tokenOf = (response: Response) =>
  /session=([^;]+)/.exec(cookieOf(response))![1];

it("signs in the chosen customer and redirects to returnTo", async () => {
  const response = await post({
    customerId: OVERDRAWN,
    returnTo: "/insights?month=2026-11",
  });

  expect(response.status).toBe(303);
  expect(response.headers.get("location")).toBe(
    "http://localhost:3000/insights?month=2026-11",
  );
  expect(await verifySession(tokenOf(response))).toBe(OVERDRAWN);
});

it("sets an httpOnly Lax cookie that lasts 8 hours, not Secure on http", async () => {
  const cookie = cookieOf(await post({ customerId: SAMPLE }));

  expect(cookie).toMatch(/HttpOnly/i);
  expect(cookie).toMatch(/SameSite=lax/i);
  expect(cookie).toMatch(/Max-Age=28800/);
  expect(cookie).not.toMatch(/Secure/i);
});

it("sets Secure over https", async () => {
  const cookie = cookieOf(
    await post({ customerId: SAMPLE }, "https://demo.example"),
  );

  expect(cookie).toMatch(/Secure/i);
});

it("ignores an off-site returnTo", async () => {
  const response = await post({
    customerId: SAMPLE,
    returnTo: "https://evil.example",
  });

  expect(response.headers.get("location")).toBe(
    "http://localhost:3000/overview",
  );
});

it("rejects an unknown customer without a cookie", async () => {
  const response = await post({ customerId: "admin" });

  expect(response.status).toBe(303);
  expect(response.headers.get("location")).toBe(
    "http://localhost:3000/sign-in",
  );
  expect(response.headers.get("set-cookie")).toBeNull();
});

it("sends a body that isn't a form back to sign-in", async () => {
  const response = await POST(
    new Request("http://localhost:3000/api/auth/guest", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ customerId: SAMPLE }),
    }),
  );

  expect(response.status).toBe(303);
  expect(response.headers.get("location")).toBe(
    "http://localhost:3000/sign-in",
  );
  expect(response.headers.get("set-cookie")).toBeNull();
});
