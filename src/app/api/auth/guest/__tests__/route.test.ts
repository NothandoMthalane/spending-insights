// @vitest-environment node
import { expect, it, vi } from "vitest";

import { verifySession } from "@/server/auth/session";
import { POST } from "../route";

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
    customerId: "overdrawn",
    returnTo: "/insights?month=2026-11",
  });

  expect(response.status).toBe(303);
  expect(response.headers.get("location")).toBe(
    "http://localhost:3000/insights?month=2026-11",
  );
  expect(await verifySession(tokenOf(response))).toBe("overdrawn");
});

it("sets an httpOnly Lax cookie that lasts 8 hours, not Secure on http", async () => {
  const cookie = cookieOf(await post({ customerId: "sample" }));

  expect(cookie).toMatch(/HttpOnly/i);
  expect(cookie).toMatch(/SameSite=lax/i);
  expect(cookie).toMatch(/Max-Age=28800/);
  expect(cookie).not.toMatch(/Secure/i);
});

it("sets Secure over https", async () => {
  const cookie = cookieOf(
    await post({ customerId: "sample" }, "https://demo.example"),
  );

  expect(cookie).toMatch(/Secure/i);
});

it("ignores an off-site returnTo", async () => {
  const response = await post({
    customerId: "sample",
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
