export const DEFAULT_RETURN_TO = "/overview";

export function sanitizeReturnTo(value: unknown): string {
  if (typeof value !== "string") return DEFAULT_RETURN_TO;
  if (!/^\/(?![/\\])[^\u0000-\u001f\u007f\\]*$/.test(value)) {
    return DEFAULT_RETURN_TO;
  }
  if (/^\/(sign-in|api\/auth)(?:[/?#]|$)/.test(value)) return DEFAULT_RETURN_TO;

  return value;
}

export function buildSignInPath(returnTo: string): string {
  return `/sign-in?${new URLSearchParams({ returnTo })}`;
}
