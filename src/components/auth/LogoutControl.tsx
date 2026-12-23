"use client";

import { useRef, useState } from "react";
import { Button, IconButton } from "@/components/ui/Button";
import { ConfirmationDialog } from "@/components/ui/ConfirmationDialog";
import { Icon } from "@/components/ui/Icon";
import { DEMO_CREDENTIALS, DEMO_USER, LOGIN_PARAMS, endSession, navigateTo } from "@/lib/auth";
import { routes } from "@/lib/routes";

type LogoutTrigger =
  /** ≥1280px sidebar footer: identity + "Log out" button. */
  | "sidebar"
  /** 768–1279px rail footer: 44px icon button. */
  | "rail"
  /** <768px page header: account icon button (the bottom bar has no room). */
  | "header";

/**
 * Log out with a confirmation step. All three triggers open the same dialog, which also
 * shows who is signed in. Logging out ends the demo session only; saved demo edits
 * (status updates, acknowledgements) stay in this browser's localStorage.
 */
export function LogoutControl({ trigger, className }: { trigger: LogoutTrigger; className?: string }) {
  const [open, setOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);

  return (
    <>
      {trigger === "sidebar" ? (
        <div className={className}>
          <p className="text-label text-on-surface">{DEMO_USER.displayName}</p>
          <p className="text-caption text-on-surface-secondary">{DEMO_USER.role}</p>
          <Button ref={triggerRef} size="sm" icon="logout" onClick={() => setOpen(true)} className="mt-3 w-full">
            Log out
          </Button>
        </div>
      ) : (
        <IconButton
          ref={triggerRef}
          icon={trigger === "rail" ? "logout" : "manageAccounts"}
          label={trigger === "rail" ? `Log out (${DEMO_USER.displayName})` : `Account: ${DEMO_USER.displayName}`}
          variant={trigger === "rail" ? "ghost" : "secondary"}
          aria-haspopup="dialog"
          onClick={() => setOpen(true)}
          className={className}
        />
      )}

      <ConfirmationDialog
        open={open}
        title="Log out of ProdMon OS?"
        description="You'll return to the sign-in page."
        confirmLabel="Log out"
        busyLabel="Logging out…"
        onCancel={() => setOpen(false)}
        onConfirm={() => {
          endSession();
          navigateTo(`${routes.login}?${LOGIN_PARAMS.signedOut}=1`);
        }}
        returnFocusRef={triggerRef}
      >
        <div className="flex flex-col gap-4">
          <div className="flex items-start gap-3 rounded-card border border-border bg-surface-subtle p-4">
            <Icon name="person" size={24} className="mt-0.5 shrink-0 text-primary" />
            <dl className="min-w-0">
              <dt className="sr-only">Signed in as</dt>
              <dd className="text-label text-on-surface">{DEMO_USER.displayName}</dd>
              <dd className="text-caption text-on-surface-secondary">{DEMO_USER.role}</dd>
              <dd className="font-mono text-mono text-on-surface-secondary">Demo account: {DEMO_CREDENTIALS.username}</dd>
            </dl>
          </div>
          <p className="text-body text-on-surface-secondary">Your saved demo edits (status updates and acknowledgements) stay in this browser.</p>
        </div>
      </ConfirmationDialog>
    </>
  );
}
