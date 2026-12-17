import { expect, it } from "vitest";

import nextConfig, { SECURITY_HEADERS } from "../next.config";

it("builds a standalone server for the container", () => {
  expect(nextConfig.output).toBe("standalone");
});

it("sends the security headers on every route", async () => {
  const rules = (await nextConfig.headers?.()) ?? [];

  expect(rules).toEqual([{ source: "/:path*", headers: SECURITY_HEADERS }]);
  expect(SECURITY_HEADERS.map(({ key }) => key)).toEqual([
    "X-Content-Type-Options",
    "Referrer-Policy",
    "X-Frame-Options",
    "Permissions-Policy",
  ]);
});
