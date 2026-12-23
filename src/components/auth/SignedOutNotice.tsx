"use client";

import { useSearchParams } from "next/navigation";
import { Icon } from "@/components/ui/Icon";
import { LOGIN_PARAMS } from "@/lib/auth";

/** "You have signed out." after Log out (/login?signedOut=1). Rendered inside Suspense. */
export function SignedOutNotice() {
  const signedOut = useSearchParams().get(LOGIN_PARAMS.signedOut) === "1";
  return (
    <div role="status" aria-live="polite">
      {signedOut ? (
        <p className="flex items-center gap-2 rounded-btn border border-running-border bg-running-bg px-3 py-2.5 text-body text-running">
          <Icon name="checkCircle" size={20} className="shrink-0" />
          You have signed out. Your saved demo edits stay in this browser.
        </p>
      ) : null}
    </div>
  );
}
