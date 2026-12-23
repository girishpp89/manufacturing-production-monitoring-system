"use client";

import { useEffect, useId, useRef, type ReactNode, type RefObject } from "react";
import { cx } from "@/lib/cx";
import { IconButton } from "./Button";

/*
 * Modal overlay on the native <dialog> element (showModal): the rest of the page becomes
 * inert, Escape fires `cancel`, and the dialog renders in the top layer.
 * This component adds: controlled open state, initial focus, focus restoration,
 * background scroll lock and the responsive placements from the approved frames:
 *   placement="center" → centred modal ≥768px (update status, acknowledgement)
 *   placement="side"   → right drawer ≥768px (machine / alert details)
 *   below 768px both become a bottom sheet with a sticky footer.
 * Sheets and drawers slide in and out, centred dialogs fade and scale; see `dialog[data-placement]`
 * in globals.css (pure CSS on the [open] state, so closing animates too).
 */

let scrollLocks = 0;
function lockScroll(): () => void {
  const root = document.documentElement;
  if (scrollLocks === 0) root.style.overflow = "hidden";
  scrollLocks += 1;
  return () => {
    scrollLocks = Math.max(0, scrollLocks - 1);
    if (scrollLocks === 0) root.style.overflow = "";
  };
}

export interface DialogProps {
  open: boolean;
  /** Called when the user asks to close (Escape, close button, backdrop when enabled). */
  onClose: () => void;
  title: string;
  description?: ReactNode;
  /** Content above the title, e.g. ID + status badges in detail drawers. */
  eyebrow?: ReactNode;
  placement?: "center" | "side";
  children: ReactNode;
  footer?: ReactNode;
  /** Element to focus on open. Defaults to the title, so the dialog name is read first. */
  initialFocusRef?: RefObject<HTMLElement | null>;
  /** Focus target on close when the opener no longer exists or can't take focus (e.g. now disabled). */
  returnFocusRef?: RefObject<HTMLElement | null>;
  /** Defaults to true for side drawers, false for centred (form/confirmation) dialogs. */
  closeOnBackdrop?: boolean;
  /** False while an action is in progress: Escape, backdrop and × are ignored. */
  dismissible?: boolean;
  closeLabel?: string;
}

/**
 * Returns focus after a dialog closes. The opener comes first; if it was removed or can't
 * take focus (an Acknowledge button replaced by a disabled "Acknowledged"), try the
 * caller's fallback, then a dialog still open underneath (e.g. the alert drawer), then
 * the main content, so keyboard and screen-reader users are never dropped on <body>.
 */
function restoreFocus(opener: HTMLElement | SVGElement | null, fallback: HTMLElement | null) {
  const candidates: (HTMLElement | SVGElement | null)[] = [
    opener,
    fallback,
    document.querySelector<HTMLElement>("dialog[open] [data-dialog-title]"),
    document.getElementById("main-content"),
  ];
  for (const candidate of candidates) {
    if (!candidate?.isConnected) continue;
    candidate.focus();
    if (document.activeElement === candidate) return;
  }
}

export function Dialog({
  open,
  onClose,
  title,
  description,
  eyebrow,
  placement = "center",
  children,
  footer,
  initialFocusRef,
  returnFocusRef,
  closeOnBackdrop = placement === "side",
  dismissible = true,
  closeLabel = "Close",
}: DialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const titleId = useId();
  const descriptionId = useId();
  // Set while our own cleanup closes the element. The native `close` event fires afterwards,
  // possibly after unmount (e.g. a link inside the drawer navigated away); it must not be
  // reported as a user close, or the caller would undo that navigation.
  const closingInternally = useRef(false);
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!open || !dialog) return;

    // SVG openers count too (the dashboard floor schematic's machine nodes).
    const active = document.activeElement;
    const opener = active !== document.body && (active instanceof HTMLElement || active instanceof SVGElement) ? active : null;
    const fallback = returnFocusRef?.current ?? null;
    if (!dialog.open) dialog.showModal();
    const releaseScroll = lockScroll();
    (initialFocusRef?.current ?? titleRef.current)?.focus();

    return () => {
      if (dialog.open) {
        closingInternally.current = true;
        dialog.close();
      }
      releaseScroll();
      restoreFocus(opener, fallback);
    };
  }, [open, initialFocusRef, returnFocusRef]);

  return (
    <dialog
      ref={dialogRef}
      data-placement={placement}
      aria-labelledby={titleId}
      aria-describedby={description ? descriptionId : undefined}
      onCancel={(event) => {
        // Keep React state as the source of truth: never let Escape close it natively.
        event.preventDefault();
        if (dismissible) onClose();
      }}
      onClose={() => {
        if (closingInternally.current) {
          closingInternally.current = false;
          return;
        }
        // Browser-forced close (e.g. repeated Escape): sync state if we still think it's open.
        if (open) onClose();
      }}
      onClick={(event) => {
        // Clicks on ::backdrop target the <dialog> itself; the panel fills the dialog box.
        if (event.target === event.currentTarget && closeOnBackdrop && dismissible) {
          onClose();
        }
      }}
      className={cx(
        "m-0 max-h-none max-w-none border-0 bg-transparent p-0 text-on-surface",
        // Mobile: bottom sheet.
        "fixed inset-x-0 top-auto bottom-0 w-full",
        placement === "center"
          ? "md:inset-0 md:m-auto md:h-fit md:w-[min(100%-2rem,32rem)]"
          : "md:inset-y-0 md:top-0 md:right-0 md:left-auto md:h-dvh md:w-drawer md:max-w-full",
      )}
    >
      <div
        className={cx(
          "flex max-h-[92dvh] flex-col overflow-hidden bg-surface shadow-overlay",
          "rounded-t-card",
          placement === "center" ? "md:max-h-[calc(100dvh-4rem)] md:rounded-card" : "md:h-dvh md:max-h-none md:rounded-none",
        )}
      >
        <header className="flex items-start gap-3 border-b border-border bg-surface-subtle px-4 py-4 md:px-6">
          <div className="min-w-0 flex-1">
            {eyebrow ? <div className="mb-2 flex flex-wrap items-center gap-2">{eyebrow}</div> : null}
            <h2 ref={titleRef} id={titleId} tabIndex={-1} data-dialog-title className="text-section text-on-surface focus:outline-none">
              {title}
            </h2>
            {description ? (
              <p id={descriptionId} className="text-caption text-on-surface-secondary">
                {description}
              </p>
            ) : null}
          </div>
          <IconButton
            icon="close"
            label={closeLabel}
            disabled={!dismissible}
            onClick={() => dismissible && onClose()}
          />
        </header>
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-4 md:px-6 md:py-5">{children}</div>
        {footer ? (
          <footer className="border-t border-border bg-surface-subtle px-4 pt-4 pb-[max(1rem,env(safe-area-inset-bottom))] md:px-6">
            {footer}
          </footer>
        ) : null}
      </div>
    </dialog>
  );
}
