"use client";

import { useEffect } from "react";
import { hasSession, loginHref, navigateTo } from "@/lib/auth";

/**
 * The proxy checks the session on every request, but a page restored from the browser's
 * back/forward cache after Log out never reaches the server. This re-checks the cookie when
 * a console page mounts or is shown again and sends the visitor to sign in if it's gone.
 */
export function SessionGuard() {
  useEffect(() => {
    const check = () => {
      if (!hasSession()) navigateTo(loginHref(`${window.location.pathname}${window.location.search}`));
    };
    check();
    window.addEventListener("pageshow", check);
    return () => window.removeEventListener("pageshow", check);
  }, []);
  return null;
}
