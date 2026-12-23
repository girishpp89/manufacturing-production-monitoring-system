"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Icon } from "@/components/ui/Icon";
import { LOGIN_PARAMS } from "@/lib/auth";

/** How long the "signed out" confirmation stays on screen. */
export const SIGNED_OUT_NOTICE_MS = 5000;

/**
 * "You have signed out." after Log out (/login?signedOut=1). Rendered inside Suspense.
 * It confirms the action, then hides itself after a few seconds. The flag is also removed
 * from the address (keeping ?next=), so a reload doesn't repeat a stale confirmation.
 * The polite live region stays mounted, so screen readers hear the message once.
 */
export function SignedOutNotice() {
  const signedOut = useSearchParams().get(LOGIN_PARAMS.signedOut) === "1";
  const [expired, setExpired] = useState(false);

  useEffect(() => {
    if (!signedOut) return;
    const timer = window.setTimeout(() => {
      setExpired(true);
      const url = new URL(window.location.href);
      url.searchParams.delete(LOGIN_PARAMS.signedOut);
      window.history.replaceState(window.history.state, "", `${url.pathname}${url.search}${url.hash}`);
    }, SIGNED_OUT_NOTICE_MS);
    return () => window.clearTimeout(timer);
  }, [signedOut]);

  return (
    <div role="status" aria-live="polite" className="empty:hidden">
      {signedOut && !expired ? (
        <p className="flex items-center gap-2 rounded-btn border border-running-border bg-running-bg px-3 py-2.5 text-body text-running">
          <Icon name="checkCircle" size={20} className="shrink-0" />
          You have signed out. Your demo edits are kept.
        </p>
      ) : null}
    </div>
  );
}
