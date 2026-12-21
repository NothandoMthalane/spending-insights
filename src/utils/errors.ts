export const ERROR_MESSAGES = {
  INVALID_CURSOR: "Invalid cursor",
  UNKNOWN_CUSTOMER: "Unknown customer",
  SERVICE_UNAVAILABLE: "Service unavailable",
} as const;

export type ErrorCode = keyof typeof ERROR_MESSAGES;

export type CodedError = Error & { code: ErrorCode };

export function buildError(code: ErrorCode): CodedError {
  return Object.assign(new Error(ERROR_MESSAGES[code]), { code });
}

export function hasErrorCode(error: unknown, code: ErrorCode): boolean {
  return error instanceof Error && "code" in error && error.code === code;
}
