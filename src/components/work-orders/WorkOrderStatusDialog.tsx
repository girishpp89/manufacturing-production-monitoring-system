"use client";

import { useId, useRef, useState, type FormEvent } from "react";
import { useToast } from "@/components/feedback/Toast";
import { StatusBadge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { FormField } from "@/components/ui/FormField";
import { Icon } from "@/components/ui/Icon";
import { Select, Textarea } from "@/components/ui/inputs";
import { useAppData } from "@/context/AppDataProvider";
import type { WorkOrder } from "@/types/domain";
import type { OrderStatus } from "@/types/status";
import { DELAY_REASON_MAX_LENGTH, statusOptions } from "@/utils/transitions";

export type StatusDialogMode = "status" | "reason";

interface WorkOrderStatusDialogProps {
  order: WorkOrder;
  /** "reason" opens focused on the delay reason (Edit Delay Reason). */
  mode: StatusDialogMode;
  onClose: () => void;
}

/**
 * Update Status / Edit Delay Reason. Mount it only while open (the parent renders it
 * conditionally), so every opening starts from the saved record and Cancel, Escape or ×
 * discard the draft without touching the data. Validation and the activity entry come from
 * the shared transition rules (utils/transitions) via the store; this form only collects input.
 */
export function WorkOrderStatusDialog({ order, mode, onClose }: WorkOrderStatusDialogProps) {
  const { updateWorkOrderStatus } = useAppData();
  const { showToast } = useToast();
  const formId = useId();
  const reasonRef = useRef<HTMLTextAreaElement>(null);
  const statusRef = useRef<HTMLSelectElement>(null);
  const saving = useRef(false);

  const options = statusOptions(order);
  const [status, setStatus] = useState<OrderStatus>(order.status);
  const [reason, setReason] = useState(order.delayReason ?? "");
  const [errors, setErrors] = useState<{ status?: string; reason?: string }>({});

  const terminal = options.length === 1 && order.status === "Complete";
  const leavingDelay = order.status === "Delayed" && status !== "Delayed";

  function submit(event: FormEvent) {
    event.preventDefault();
    if (saving.current) return; // ignore double submits
    saving.current = true;
    try {
      const result = updateWorkOrderStatus(order.id, { status, reason });
      if (!result.ok) {
        setErrors({ [result.field]: result.message });
        (result.field === "reason" ? reasonRef : statusRef).current?.focus();
        return;
      }
      onClose();
      if (result.kind === "no-op") {
        showToast({ tone: "info", title: "No changes to save", description: `${order.id} was left as it was.` });
        return;
      }
      showToast({
        tone: "success",
        title: result.kind === "reason-edit" ? `${order.id} delay reason updated` : `${order.id} is now ${result.order.status}`,
        description: result.persisted
          ? "Added to the activity history. Quantities are unchanged."
          : "Recorded for this visit only: browser storage is unavailable.",
      });
    } finally {
      saving.current = false;
    }
  }

  return (
    <Dialog
      open
      onClose={onClose}
      title={mode === "reason" ? "Edit Delay Reason" : "Update Work Order Status"}
      description="Record status or revise delay reason"
      initialFocusRef={mode === "reason" ? reasonRef : statusRef}
      footer={
        <div className="grid grid-cols-1 gap-3 min-[360px]:grid-cols-2 md:flex md:justify-end">
          <Button onClick={onClose}>Cancel</Button>
          <Button type="submit" form={formId} variant="primary" disabled={terminal}>
            Save Changes
          </Button>
        </div>
      }
    >
      <form id={formId} noValidate onSubmit={submit} className="flex flex-col gap-5">
        <dl className="grid gap-3 rounded-card border border-border bg-surface-subtle p-4 min-[360px]:grid-cols-2">
          <div>
            <dt className="text-caption tracking-wide text-on-surface-secondary uppercase">Work order</dt>
            <dd className="text-body text-on-surface">
              <span className="font-mono text-mono">{order.id}</span> · {order.product}
            </dd>
          </div>
          <div>
            <dt className="text-caption tracking-wide text-on-surface-secondary uppercase">Current status</dt>
            <dd>
              <StatusBadge kind="order" value={order.status} />
            </dd>
          </div>
          <div className="min-[360px]:col-span-2">
            <dt className="text-caption tracking-wide text-on-surface-secondary uppercase">Recorded quantity (not editable here)</dt>
            <dd className="font-mono text-mono text-on-surface">
              {order.completedUnits}/{order.targetUnits} units · {order.rejectedUnits} rejected
            </dd>
          </div>
        </dl>

        {terminal ? (
          <p className="flex gap-2 rounded-btn border border-border bg-surface-subtle p-3 text-body text-on-surface">
            <Icon name="info" size={20} className="mt-px shrink-0 text-on-surface-secondary" />
            Complete is final: this order&apos;s status can&apos;t be changed.
          </p>
        ) : (
          <FormField
            label="New Status"
            required
            error={errors.status}
            hint={options.find((o) => !o.allowed)?.unavailableReason ? `Complete is unavailable: ${options.find((o) => !o.allowed)?.unavailableReason}` : undefined}
          >
            {(control) => (
              <Select
                {...control}
                ref={statusRef}
                value={status}
                onChange={(event) => {
                  setStatus(event.target.value as OrderStatus);
                  setErrors({});
                }}
              >
                {options.map((option) => (
                  <option key={option.status} value={option.status} disabled={!option.allowed}>
                    {option.status}
                    {option.current ? " (current)" : ""}
                    {!option.allowed ? " (unavailable)" : ""}
                  </option>
                ))}
              </Select>
            )}
          </FormField>
        )}

        {status === "Delayed" ? (
          <FormField
            label="Delay Reason"
            labelHint="(Required when Delayed)"
            required
            error={errors.reason}
            hint={`${reason.trim().length}/${DELAY_REASON_MAX_LENGTH} characters. Changes are added to the activity history.`}
          >
            {(control) => (
              <Textarea
                {...control}
                ref={reasonRef}
                rows={3}
                value={reason}
                onChange={(event) => {
                  setReason(event.target.value);
                  if (errors.reason) setErrors({});
                }}
              />
            )}
          </FormField>
        ) : null}

        {leavingDelay ? (
          <p className="flex gap-2 rounded-btn border border-warning-border bg-warning-bg p-3 text-body text-on-surface">
            <Icon name="info" size={20} className="mt-px shrink-0 text-warning" />
            <span>
              The current delay reason (“{order.delayReason}”) will be cleared and kept in the activity history. This does not resolve any
              machine fault or alert.
            </span>
          </p>
        ) : null}
      </form>
    </Dialog>
  );
}
