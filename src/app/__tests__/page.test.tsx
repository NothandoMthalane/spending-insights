import { expect, it, vi } from "vitest";

import HomePage from "../page";

const { redirect } = vi.hoisted(() => ({
  redirect: vi.fn(() => {
    throw new Error("NEXT_REDIRECT");
  }),
}));
vi.mock("next/navigation", () => ({ redirect }));

it("redirects to the overview", () => {
  expect(() => HomePage()).toThrow("NEXT_REDIRECT");
  expect(redirect).toHaveBeenCalledWith("/overview");
});
