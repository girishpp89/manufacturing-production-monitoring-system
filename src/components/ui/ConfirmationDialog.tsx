"use client";

import { useRef, useState, type ReactNode, type RefObject } from "react";
import { ErrorState } from "@/components/feedback/states";
import { Button } from "./Button";
import { Dialog } from "./Dialog";

interface ConfirmationDialogProps {
  open: boolean;
  title: string;
  description?: ReactNode;
  eyebrow?: ReactNode;
  /** Summary of what will change (record, impact, caveats). */
  children: ReactNode;
  confirmLabel: string;
  busyLabel?: string;
  cancelLabel?: string;
  tone?: "primary" | "destructive";
  /** May return a promise; the dialog stays open and shows a retryable error if it rejects. */
  onConfirm: () => void | Promise<void>;
  onCancel: () => void;
  /** Where focus goes on close if the element that opened the dialog is gone or disabled. */
  returnFocusRef?: RefObject<HTMLElement | null>;
}

/**
 * Explicit confirm/cancel step. Confirm runs at most once at a time (double clicks and
 * Enter repeats are ignored), Cancel/Escape never call onConfirm, and a failed confirm
 * keeps the dialog open with a Retry that re-runs the same action.
 */
export function ConfirmationDialog({
  open,
  title,
  description,
  eyebrow,
  children,
  confirmLabel,
  busyLabel = "Saving…",
  cancelLabel = "Cancel",
  tone = "primary",
  onConfirm,
  onCancel,
  returnFocusRef,
}: ConfirmationDialogProps) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inFlight = useRef(false);
  const cancelRef = useRef<HTMLButtonElement>(null);

  async function confirm() {
    if (inFlight.current) return;
    inFlight.current = true;
    setBusy(true);
    setError(null);
    try {
      await onConfirm();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "The action could not be completed.");
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  }

  function cancel() {
    if (inFlight.current) return;
    setError(null);
    onCancel();
  }

  return (
    <Dialog
      open={open}
      onClose={cancel}
      title={title}
      description={description}
      eyebrow={eyebrow}
      dismissible={!busy}
      initialFocusRef={cancelRef}
      returnFocusRef={returnFocusRef}
      footer={
        <div className="grid grid-cols-1 gap-3 min-[360px]:grid-cols-2 md:flex md:justify-end">
          <Button ref={cancelRef} onClick={cancel} disabled={busy}>
            {cancelLabel}
          </Button>
          <Button
            variant={tone === "destructive" ? "destructive" : "primary"}
            loading={busy}
            loadingLabel={busyLabel}
            onClick={() => void confirm()}
          >
            {confirmLabel}
          </Button>
        </div>
      }
    >
      <div className="flex flex-col gap-4">
        {children}
        {error ? (
          <ErrorState compact title="Not saved" description={error} onRetry={() => void confirm()} retryLabel="Retry" />
        ) : null}
      </div>
    </Dialog>
  );
}
