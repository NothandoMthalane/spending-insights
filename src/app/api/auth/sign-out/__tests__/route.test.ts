// @vitest-environment node
import { expect, it } from "vitest";

import { POST } from "../route";

it("clears the cookie and returns to sign-in", async () => {
  const response = await POST(
    new Request("http://localhost:3000/api/auth/sign-out", { method: "POST" }),
  );

  expect(response.status).toBe(303);
  expect(response.headers.get("location")).toBe(
    "http://localhost:3000/sign-in",
  );
  expect(response.headers.get("set-cookie")).toMatch(/Max-Age=0/);
});
