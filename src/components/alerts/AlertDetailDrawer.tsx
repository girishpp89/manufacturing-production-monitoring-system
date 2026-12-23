"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { StatusBadge } from "@/components/ui/Badge";
import { Button, ButtonLink } from "@/components/ui/Button";
import { useRetainedValue } from "@/hooks/useRetainedValue";
import { Dialog } from "@/components/ui/Dialog";
import { Icon } from "@/components/ui/Icon";
import { describeFilters, hrefWithGlobalFilters, plantLabel, shiftLabel, type GlobalFilters } from "@/lib/filters";
import { QUERY, routes } from "@/lib/routes";
import type { Alert, Dataset } from "@/types/domain";
import { isAlertInScope } from "@/utils/alerts";
import { formatDateTime } from "@/utils/format";
import { contextReference, isOverdue, machineStates } from "@/utils/kpi";
import { acknowledgementImpact } from "./AcknowledgeAlertDialog";

interface AlertDetailDrawerProps {
  /** Alert ID from the URL (?alert=), or null when closed. */
  alertId: string | null;
  dataset: Dataset;
  filters: GlobalFilters;
  pathname: string;
  onClose: () => void;
  onAcknowledge: (alert: Alert) => void;
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col gap-1">
      <dt className="text-caption tracking-wide text-on-surface-secondary uppercase">{label}</dt>
      <dd className="text-body text-on-surface">{children}</dd>
    </div>
  );
}

function RelatedCard({ label, title, detail, action }: { label: string; title: ReactNode; detail: ReactNode; action: ReactNode }) {
  return (
    <li className="flex flex-wrap items-center justify-between gap-3 rounded-card border border-border p-4">
      <div className="min-w-0">
        <p className="text-caption tracking-wide text-on-surface-secondary uppercase">{label}</p>
        <p className="font-mono text-mono text-on-surface">{title}</p>
        <div className="mt-1 flex flex-wrap items-center gap-1 text-caption text-on-surface-secondary">{detail}</div>
      </div>
      {action}
    </li>
  );
}

/**
 * Alert detail (side drawer ≥768px, bottom sheet below): message, current state of the
 * referenced machine/order as recorded in the data, severity, time, acknowledgement and
 * links. Resolves any alert ID; one outside the current filters is labelled, with an explicit
 * context switch, never a silent one.
 */
export function AlertDetailDrawer({ alertId, dataset, filters, pathname, onClose, onAcknowledge }: AlertDetailDrawerProps) {
  // Keeps the last alert shown while the drawer slides out after closing.
  const shownId = useRetainedValue(alertId);
  const alert = shownId ? dataset.alerts.find((a) => a.id === shownId) : undefined;

  if (alertId && !alert) {
    return (
      <Dialog open onClose={onClose} placement="side" title="Alert not found" footer={<Button onClick={onClose}>Close</Button>}>
        <p className="text-body text-on-surface">
          There is no alert <span className="font-mono text-mono">{alertId}</span> in the demo data. The link may be mistyped.
        </p>
      </Dialog>
    );
  }

  const machineState =
    alert?.referenceType === "machine"
      ? machineStates(dataset, { plantId: null, shiftId: null, date: alert.date }).find((s) => s.machine.id === alert.referenceId)
      : undefined;
  const orderId = alert ? (alert.referenceType === "workOrder" ? alert.referenceId : alert.relatedWorkOrderId) : null;
  const order = orderId ? dataset.workOrders.find((o) => o.id === orderId) : undefined;
  const orderOverdue = order ? isOverdue(order, contextReference(dataset, { date: order.productionDate, shiftId: null }).epoch) : false;
  const alertContext: GlobalFilters | null = alert ? { plantId: alert.plantId, shiftId: alert.shiftId, date: alert.date } : null;

  return (
    <Dialog
      open={alertId !== null}
      onClose={onClose}
      placement="side"
      title={alert?.message ?? ""}
      eyebrow={
        alert ? (
          <span className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-mono text-on-surface-secondary">{alert.id}</span>
            <StatusBadge kind="severity" value={alert.severity} />
            <StatusBadge kind="acknowledgement" value={alert.acknowledged ? "Acknowledged" : "Unacknowledged"} severity={alert.severity} />
          </span>
        ) : null
      }
      description={alert ? `${plantLabel(alert.plantId)} · ${shiftLabel(alert.shiftId)} · operational exception` : undefined}
      footer={
        alert ? (
          <div className="grid grid-cols-1 gap-3 min-[360px]:grid-cols-2 md:flex md:justify-between">
            <Button onClick={onClose}>Close</Button>
            {alert.acknowledged ? (
              <Button variant="primary" disabled aria-describedby="alert-ack-state">
                Acknowledged
              </Button>
            ) : (
              <Button variant="primary" onClick={() => onAcknowledge(alert)}>
                Acknowledge Alert
              </Button>
            )}
          </div>
        ) : null
      }
    >
      {alert && alertContext ? (
        <div className="flex flex-col gap-6">
          {!isAlertInScope(alert, filters) ? (
            <p role="note" className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-btn border border-warning-border bg-warning-bg p-3 text-body text-on-surface">
              <Icon name="info" size={20} className="shrink-0 text-warning" />
              <span className="min-w-0 flex-1">
                {alert.id} was raised in {describeFilters(alertContext)}, outside your current filters.
              </span>
              <Link href={hrefWithGlobalFilters(pathname, alertContext, { [QUERY.alert]: alert.id })} className="inline-flex min-h-11 items-center text-label text-primary hover:underline">
                Switch filters to this context
              </Link>
            </p>
          ) : null}

          <section className="flex flex-col gap-3" aria-labelledby="alert-impact-title">
            <h3 id="alert-impact-title" className="text-label text-on-surface">
              Message &amp; current state
            </h3>
            <div className={alert.severity === "Critical" ? "rounded-card border border-critical-border bg-critical-bg p-4" : "rounded-card border border-border bg-surface-subtle p-4"}>
              <p className="text-label text-on-surface">{alert.message}</p>
              <ul className="mt-2 flex flex-col gap-1 text-body text-on-surface-secondary">
                {machineState ? (
                  <li>
                    {machineState.machine.id} ({machineState.machine.name}):{" "}
                    {machineState.snapshot ? `${machineState.snapshot.status} in the latest snapshot of the day. ${machineState.snapshot.conditionNotes}.` : "no snapshot recorded."}
                  </li>
                ) : null}
                {order ? (
                  <li>
                    {order.id} ({order.product}): {order.status}
                    {orderOverdue ? ", overdue" : ""}, {order.completedUnits}/{order.targetUnits} units
                    {order.delayReason ? `. Delay reason: ${order.delayReason}` : ""}.
                  </li>
                ) : null}
              </ul>
            </div>
          </section>

          <dl className="grid gap-4 rounded-card border border-border bg-surface-subtle p-4 sm:grid-cols-2">
            <Field label="Severity">{alert.severity}</Field>
            <Field label="Acknowledgement">
              {/* Live: the page's toast is inert behind this modal drawer, so announce here. */}
              <span id="alert-ack-state" aria-live="polite">
                {alert.acknowledged
                  ? `Acknowledged${alert.acknowledgedAt ? ` ${formatDateTime(alert.acknowledgedAt)}` : ""}${alert.acknowledgedBy ? ` by ${alert.acknowledgedBy}` : ""}`
                  : "Unacknowledged"}
              </span>
            </Field>
            <Field label="Raised">
              <span className="font-mono text-mono">{formatDateTime(alert.timestamp, true)} IST</span>
            </Field>
            <Field label="Context">
              {plantLabel(alert.plantId)} · {shiftLabel(alert.shiftId, true)}
            </Field>
          </dl>

          <section className="flex flex-col gap-3" aria-labelledby="alert-related-title">
            <h3 id="alert-related-title" className="text-label text-on-surface">
              Related records
            </h3>
            <ul className="flex flex-col gap-3">
              {machineState ? (
                <RelatedCard
                  label="Related machine"
                  title={`${machineState.machine.id} · ${machineState.machine.name}`}
                  detail={
                    <>
                      {machineState.snapshot ? <StatusBadge kind="machine" value={machineState.snapshot.status} /> : null}
                      {plantLabel(machineState.machine.plantId)} · Line {machineState.machine.lineId}
                    </>
                  }
                  action={
                    <ButtonLink
                      size="sm"
                      href={hrefWithGlobalFilters(routes.machines, { ...filters, date: alert.date }, { [QUERY.machine]: machineState.machine.id })}
                    >
                      Inspect Machine
                    </ButtonLink>
                  }
                />
              ) : null}
              {order ? (
                <RelatedCard
                  label="Related work order"
                  title={`${order.id} · ${order.product}`}
                  detail={
                    <>
                      <StatusBadge kind="order" value={order.status} />
                      {orderOverdue ? <StatusBadge kind="overdue" /> : null}
                      {order.priority} · {order.completedUnits}/{order.targetUnits} units
                    </>
                  }
                  action={
                    <ButtonLink size="sm" href={hrefWithGlobalFilters(routes.workOrder(order.id), filters)}>
                      View Work Order
                    </ButtonLink>
                  }
                />
              ) : null}
              {!machineState && !order ? <li className="text-body text-on-surface-secondary">No machine or work order is linked to this alert.</li> : null}
            </ul>
          </section>

          <p className="flex gap-2 rounded-card border border-warning-border bg-warning-bg p-4 text-body text-on-surface">
            <Icon name="info" size={20} className="mt-px shrink-0 text-warning" />
            <span>
              <strong className="font-semibold">Supervisor action:</strong> {acknowledgementImpact(alert)}
            </span>
          </p>
        </div>
      ) : null}
    </Dialog>
  );
}
