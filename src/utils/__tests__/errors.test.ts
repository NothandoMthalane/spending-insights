import { describe, expect, it } from "vitest";
import { buildError, hasErrorCode } from "../errors";

describe("buildError", () => {
  it("makes an Error with the code and its message", () => {
    const error = buildError("INVALID_CURSOR");
    expect(error).toBeInstanceOf(Error);
    expect(error).toMatchObject({
      code: "INVALID_CURSOR",
      message: "Invalid cursor",
    });
  });
});

describe("hasErrorCode", () => {
  it("matches only an error with that code", () => {
    const error = buildError("SERVICE_UNAVAILABLE");
    expect(hasErrorCode(error, "SERVICE_UNAVAILABLE")).toBe(true);
    expect(hasErrorCode(error, "UNKNOWN_CUSTOMER")).toBe(false);
  });

  it("is false for anything else that's thrown", () => {
    expect(hasErrorCode(new Error("Invalid cursor"), "INVALID_CURSOR")).toBe(
      false,
    );
    expect(hasErrorCode("INVALID_CURSOR", "INVALID_CURSOR")).toBe(false);
    expect(hasErrorCode(null, "INVALID_CURSOR")).toBe(false);
  });
});
