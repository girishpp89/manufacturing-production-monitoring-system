// Demo sign-in for the Shift Supervisor. This is a gate for the demo, NOT security: the
// credentials are published on the login page, checked in the browser, and the session is
// a plain cookie that the route proxy (src/proxy.ts) looks for. There is no backend.

export const DEMO_CREDENTIALS = { username: "supervisor", password: "Shift@2026" } as const;

export const DEMO_USER = {
  displayName: "Shift Supervisor",
  role: "Monitor · Update Orders · Ack Alerts",
} as const;

export const SESSION_COOKIE = "prodmon-os-session";
export const SESSION_VALUE = "demo-supervisor-v1";
/** Signed in until Log out, or 7 days. */
export const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 7;

/** Query parameters used by the login page. */
export const LOGIN_PARAMS = { next: "next", signedOut: "signedOut" } as const;

/** Username: trimmed, case-insensitive. Password: exact. */
export function checkCredentials(username: string, password: string): boolean {
  return username.trim().toLowerCase() === DEMO_CREDENTIALS.username && password === DEMO_CREDENTIALS.password;
}

export function isValidSession(value: string | undefined | null): boolean {
  return value === SESSION_VALUE;
}

/**
 * Where to go after signing in. Only same-origin paths are accepted ("/machines?line=A-L1"),
 * never "//host", "https://…", backslash tricks or the login page itself; anything else → "/".
 */
export function safeNextPath(raw: string | null | undefined): string {
  if (!raw || !raw.startsWith("/") || raw.startsWith("//") || raw.includes("\\")) return "/";
  try {
    const url = new URL(raw, "http://prodmon.local");
    if (url.origin !== "http://prodmon.local") return "/";
    if (url.pathname === "/login" || url.pathname.startsWith("/login/")) return "/";
    return `${url.pathname}${url.search}${url.hash}`;
  } catch {
    return "/";
  }
}

/** Login URL that returns to `path` (path + search) after signing in. */
export function loginHref(path: string): string {
  const next = safeNextPath(path);
  return next === "/" ? "/login" : `/login?${LOGIN_PARAMS.next}=${encodeURIComponent(next)}`;
}

export function startSession(): void {
  document.cookie = `${SESSION_COOKIE}=${SESSION_VALUE}; Path=/; Max-Age=${SESSION_MAX_AGE_SECONDS}; SameSite=Lax`;
}

export function endSession(): void {
  document.cookie = `${SESSION_COOKIE}=; Path=/; Max-Age=0; SameSite=Lax`;
}

/** True when this browser holds the demo session cookie (client only). */
export function hasSession(): boolean {
  return document.cookie.split("; ").some((pair) => pair === `${SESSION_COOKIE}=${SESSION_VALUE}`);
}

/**
 * Full-page navigation after signing in or out. A document load (rather than a client-side
 * router transition) makes the proxy re-check the cookie and drops any console pages held in
 * the client router cache, so Back after Log out can't show cached data.
 */
export function navigateTo(url: string): void {
  window.location.replace(url);
}
