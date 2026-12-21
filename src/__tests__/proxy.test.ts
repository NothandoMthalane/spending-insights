// @vitest-environment node
import { NextRequest } from "next/server";
import { expect, it } from "vitest";

import { proxy } from "../proxy";

const request = (path: string, cookie?: string) =>
  new NextRequest(`http://localhost:3000${path}`, {
    headers: cookie ? { cookie } : {},
  });

it("sends a signed-out visitor to sign-in with the page they asked for", () => {
  const response = proxy(request("/insights?month=2026-11"));

  expect(response.headers.get("location")).toBe(
    "http://localhost:3000/sign-in?returnTo=%2Finsights%3Fmonth%3D2026-11",
  );
});

it("lets a visitor with a session cookie through", () => {
  const response = proxy(request("/overview", "session=abc"));

  expect(response.headers.get("location")).toBeNull();
});
