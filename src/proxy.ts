import { NextResponse, type NextRequest } from "next/server";
import { LOGIN_PARAMS, SESSION_COOKIE, isValidSession, loginHref, safeNextPath } from "@/lib/auth";
import { routes } from "@/lib/routes";

/*
 * Demo sign-in gate (an optimistic check, not security; see src/lib/auth.ts):
 *   no session cookie → any console page redirects to /login?next=<the page and its filters>
 *   session cookie on /login → back to `next` (or the dashboard)
 * Static files and Next.js assets are excluded by the matcher.
 */
export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const signedIn = isValidSession(request.cookies.get(SESSION_COOKIE)?.value);
  const onLogin = pathname === routes.login;

  if (!signedIn && !onLogin) {
    return NextResponse.redirect(new URL(loginHref(`${pathname}${search}`), request.url));
  }
  if (signedIn && onLogin) {
    const next = safeNextPath(request.nextUrl.searchParams.get(LOGIN_PARAMS.next));
    return NextResponse.redirect(new URL(next, request.url));
  }
  return NextResponse.next();
}

export const config = {
  // Everything except Next.js internals and files with an extension (favicon.ico, images, fonts).
  matcher: ["/((?!_next/static|_next/image|.*\\.[a-zA-Z0-9]+$).*)"],
};
