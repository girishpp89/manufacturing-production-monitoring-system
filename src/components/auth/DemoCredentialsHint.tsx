"use client";

import { useEffect, useId, useRef, useState, type FocusEvent, type KeyboardEvent } from "react";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { DEMO_CREDENTIALS } from "@/lib/auth";

/**
 * "Demo credentials ⓘ": a one-line trigger under the Sign in button that reveals the demo
 * account in a popover. It opens on hover, on keyboard focus and on tap/click, so it never
 * depends on hover alone (WCAG 1.4.13): the popover can be moved into with the pointer,
 * stays open while hovered or focused, and closes with Escape, a second click or moving away.
 */
export function DemoCredentialsHint({ onFill, disabled }: { onFill: () => void; disabled?: boolean }) {
  const [open, setOpen] = useState(false);
  // Opened by click/tap: stays open until clicked again, Escape, or focus leaves.
  const [pinned, setPinned] = useState(false);
  const closeTimer = useRef<number | undefined>(undefined);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const popoverId = useId();
  // Escape returns focus to the trigger; that focus must not reopen the popover.
  const skipFocusOpen = useRef(false);

  useEffect(() => () => window.clearTimeout(closeTimer.current), []);

  const show = () => {
    window.clearTimeout(closeTimer.current);
    setOpen(true);
  };
  const hide = () => {
    window.clearTimeout(closeTimer.current);
    setOpen(false);
    setPinned(false);
  };
  // A short delay lets the pointer travel from the trigger into the popover.
  const hideSoon = () => {
    if (pinned) return;
    window.clearTimeout(closeTimer.current);
    closeTimer.current = window.setTimeout(() => setOpen(false), 200);
  };

  function onBlur(event: FocusEvent<HTMLDivElement>) {
    if (!wrapperRef.current?.contains(event.relatedTarget as Node | null)) hide();
  }

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === "Escape" && open) {
      event.stopPropagation();
      hide();
      skipFocusOpen.current = true;
      triggerRef.current?.focus();
      skipFocusOpen.current = false;
    }
  }

  return (
    <div ref={wrapperRef} className="relative flex justify-center" onMouseEnter={show} onMouseLeave={hideSoon} onBlur={onBlur} onKeyDown={onKeyDown}>
      <button
        ref={triggerRef}
        type="button"
        aria-expanded={open}
        aria-controls={popoverId}
        onFocus={() => {
          if (!skipFocusOpen.current) show();
        }}
        onClick={() => {
          if (open && pinned) {
            hide();
          } else {
            show();
            setPinned(true);
          }
        }}
        className="inline-flex min-h-11 items-center gap-1.5 rounded-btn px-2 text-label text-primary hover:text-primary-hover hover:underline"
      >
        Demo credentials
        <Icon name="info" size={18} />
      </button>

      <div
        id={popoverId}
        role="group"
        aria-label="Demo credentials"
        hidden={!open}
        className="absolute bottom-full left-1/2 z-20 mb-2 w-72 max-w-[calc(100vw-2rem)] -translate-x-1/2 rounded-card border border-border bg-surface p-4 shadow-overlay"
      >
        <p className="text-body text-on-surface-secondary">Sign in as the Shift Supervisor with:</p>
        <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1">
          <dt className="text-caption tracking-wide text-on-surface-secondary uppercase">Username</dt>
          <dd className="font-mono text-mono break-all text-on-surface">{DEMO_CREDENTIALS.username}</dd>
          <dt className="text-caption tracking-wide text-on-surface-secondary uppercase">Password</dt>
          <dd className="font-mono text-mono break-all text-on-surface">{DEMO_CREDENTIALS.password}</dd>
        </dl>
        <Button
          size="sm"
          variant="primary"
          disabled={disabled}
          onClick={() => {
            hide();
            onFill();
          }}
          className="mt-3 w-full"
        >
          Fill in demo credentials
        </Button>
      </div>
    </div>
  );
}
