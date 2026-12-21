import { expect, it } from "vitest";

import { DEFAULT_RETURN_TO, sanitizeReturnTo } from "../return-to";

it("keeps a same-site path with its query", () => {
  expect(sanitizeReturnTo("/insights?month=2026-11")).toBe(
    "/insights?month=2026-11",
  );
});

it.each([
  ["a missing value", null],
  ["an empty value", ""],
  ["a full URL", "https://evil.example/overview"],
  ["a protocol-relative URL", "//evil.example"],
  ["a backslash trick", "/\\evil.example"],
  ["a relative path", "overview"],
  ["a control character", "/over\nview"],
  ["the sign-in page", "/sign-in?returnTo=%2Foverview"],
  ["an auth endpoint", "/api/auth/sign-out"],
])("falls back to Overview for %s", (_label, value) => {
  expect(sanitizeReturnTo(value)).toBe(DEFAULT_RETURN_TO);
});
