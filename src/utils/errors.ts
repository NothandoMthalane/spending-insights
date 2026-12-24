export const ERROR_MESSAGES = {
  INVALID_CURSOR: "Invalid cursor",
  INVALID_PAGE_SIZE: "Invalid page size",
  UNKNOWN_CUSTOMER: "Unknown customer",
  INVALID_PERIOD: "Invalid period",
  PERIOD_OUT_OF_RANGE: "Period is outside the available data",
  SERVICE_UNAVAILABLE: "Service unavailable",
} as const;

export type ErrorCode = keyof typeof ERROR_MESSAGES;

export type CodedError = Error & { code: ErrorCode };

export function buildError(code: ErrorCode): CodedError {
  return Object.assign(new Error(ERROR_MESSAGES[code]), { code });
}

export function hasErrorCode(
  error: unknown,
  code: ErrorCode,
): error is CodedError {
  return error instanceof Error && "code" in error && error.code === code;
}
