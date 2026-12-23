"use client";

import type { RefObject } from "react";
import { useToast } from "@/components/feedback/Toast";
import { StatusBadge } from "@/components/ui/Badge";
import { ConfirmationDialog } from "@/components/ui/ConfirmationDialog";
import { Icon } from "@/components/ui/Icon";
import { useAppData } from "@/context/AppDataProvider";
import { plantLabel, shiftLabel } from "@/lib/filters";
import type { Alert } from "@/types/domain";
import { formatDateTime } from "@/utils/format";

interface AcknowledgeAlertDialogProps {
  /** Alert to acknowledge; null keeps the dialog closed. */
  alert: Alert | null;
  onClose: () => void;
  /** Focus target after confirming, when the Acknowledge button that opened it is replaced. */
  returnFocusRef?: RefObject<HTMLElement | null>;
}

/** What acknowledging does NOT change, phrased for the alert's own references. */
export function acknowledgementImpact(alert: Alert): string {
  const subject =
    alert.referenceType === "machine"
      ? `the ${alert.referenceId} fault or its status`
      : `${alert.referenceId}'s delay or status`;
  const order = alert.referenceType === "machine" && alert.relatedWorkOrderId ? `, or ${alert.relatedWorkOrderId}` : "";
  return `Acknowledging records that you've reviewed this alert. It does not resolve ${subject}${order}.`;
}

/**
 * Confirmation step for acknowledging an alert (dashboard, Alerts list and alert drawer).
 * Confirm runs once; success closes the dialog and announces the result in a toast.
 */
export function AcknowledgeAlertDialog({ alert, onClose, returnFocusRef }: AcknowledgeAlertDialogProps) {
  const { acknowledgeAlert } = useAppData();
  const { showToast } = useToast();

  return (
    <ConfirmationDialog
      open={alert !== null}
      title={alert ? `Acknowledge ${alert.id}?` : ""}
      eyebrow={
        alert ? (
          <span className="flex flex-wrap items-center gap-2">
            <StatusBadge kind="severity" value={alert.severity} />
            <StatusBadge kind="acknowledgement" value="Unacknowledged" severity={alert.severity} />
          </span>
        ) : null
      }
      confirmLabel="Confirm Acknowledgement"
      busyLabel="Acknowledging…"
      onCancel={onClose}
      returnFocusRef={returnFocusRef}
      onConfirm={() => {
        if (!alert) return;
        const result = acknowledgeAlert(alert.id);
        if (!result.ok) throw new Error(result.message);
        onClose();
        showToast({
          tone: "success",
          title: result.kind === "acknowledged" ? `${alert.id} acknowledged` : `${alert.id} was already acknowledged`,
          description:
            result.kind === "acknowledged" && !result.persisted
              ? "Recorded for this visit only: browser storage is unavailable."
              : "The underlying issue stays open until it is resolved on the floor.",
        });
      }}
    >
      {alert ? (
        <div className="flex flex-col gap-4">
          <dl className="grid gap-3 rounded-card border border-border bg-surface-subtle p-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <dt className="text-caption tracking-wide text-on-surface-secondary uppercase">Alert</dt>
              <dd className="text-label text-on-surface">{alert.message}</dd>
            </div>
            <div>
              <dt className="text-caption tracking-wide text-on-surface-secondary uppercase">Raised</dt>
              <dd className="font-mono text-mono text-on-surface">{formatDateTime(alert.timestamp, true)}</dd>
            </div>
            <div>
              <dt className="text-caption tracking-wide text-on-surface-secondary uppercase">Context</dt>
              <dd className="text-body text-on-surface">
                {plantLabel(alert.plantId)} · {shiftLabel(alert.shiftId)}
              </dd>
            </div>
            <div className="sm:col-span-2">
              <dt className="text-caption tracking-wide text-on-surface-secondary uppercase">References</dt>
              <dd className="font-mono text-mono text-on-surface">
                {[alert.referenceId, alert.relatedWorkOrderId].filter((v, i, all) => v && all.indexOf(v) === i).join(" · ")}
              </dd>
            </div>
          </dl>
          <p className="flex gap-2 rounded-btn border border-warning-border bg-warning-bg p-3 text-body text-on-surface">
            <Icon name="info" size={20} className="mt-px shrink-0 text-warning" />
            <span>{acknowledgementImpact(alert)}</span>
          </p>
        </div>
      ) : null}
    </ConfirmationDialog>
  );
}
