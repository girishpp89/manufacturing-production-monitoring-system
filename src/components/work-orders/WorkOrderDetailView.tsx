"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { MachineInspectionDrawer } from "@/components/machines/MachineInspectionDrawer";
import { StatusBadge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, SectionHeader } from "@/components/ui/Card";
import { Icon } from "@/components/ui/Icon";
import { useAppData } from "@/context/AppDataProvider";
import { useGlobalFilters } from "@/hooks/useGlobalFilters";
import { useQueryParamDrawer } from "@/hooks/useQueryParamDrawer";
import { cx } from "@/lib/cx";
import { describeFilters, hrefWithGlobalFilters, plantLabel, shiftLabel, type GlobalFilters } from "@/lib/filters";
import { QUERY, routes } from "@/lib/routes";
import type { ActivityEntry, WorkOrder } from "@/types/domain";
import { formatCalendarDate, formatDateTime, formatPercent, formatTime } from "@/utils/format";
import { contextReference, isOverdue, machineStates, orderProgressPct } from "@/utils/kpi";
import { activityNewestFirst, alertsForOrder, machinesForOrder } from "@/utils/work-orders";
import { OrderProgress } from "./order-display";
import { WorkOrderActions, useWorkOrderDetail } from "./WorkOrderDetailContext";

function Field({ label, children, className }: { label: string; children: ReactNode; className?: string }) {
  return (
    <div className={cx("flex min-w-0 flex-col gap-1.5", className)}>
      <dt className="text-caption tracking-wide text-on-surface-secondary uppercase">{label}</dt>
      <dd className="min-w-0 text-body text-on-surface">{children}</dd>
    </div>
  );
}

/** True when the order sits outside the selected Plant / Shift / Date. */
function outsideContext(order: WorkOrder, filters: GlobalFilters): boolean {
  return (
    order.productionDate !== filters.date ||
    (filters.plantId !== null && order.plantId !== filters.plantId) ||
    (filters.shiftId !== null && order.shiftId !== filters.shiftId)
  );
}

/** The activity entry that recorded the current delay reason (newest first). */
function delayReasonEntry(order: WorkOrder): ActivityEntry | undefined {
  return activityNewestFirst(order).find((entry) => entry.reason === order.delayReason);
}

/** Time only on the order's own date; date and time otherwise. */
function entryTime(entry: ActivityEntry, order: WorkOrder): string {
  return entry.timestamp.startsWith(order.productionDate) ? formatTime(entry.timestamp) : formatDateTime(entry.timestamp);
}

/**
 * Work-order detail: overview, active delay reason, linked machines and alerts, operation
 * sequence, quality checks and activity history, all from the shared dataset (seed plus
 * saved demo edits), so a saved update shows here and in every list at once.
 */
export function WorkOrderDetailView() {
  const { dataset } = useAppData();
  const { filters } = useGlobalFilters();
  const pathname = usePathname();
  const { order, openDialog } = useWorkOrderDetail();
  const machineDrawer = useQueryParamDrawer(QUERY.machine);

  if (!order) return null; // The route only renders for seed IDs; this guards a corrupted store.

  // Overdue is judged at the demo reference time of the order's own date (all shifts).
  const reference = contextReference(dataset, { date: order.productionDate, shiftId: null });
  const overdue = isOverdue(order, reference.epoch);
  const pct = orderProgressPct(order);
  const machines = machinesForOrder(dataset, order);
  const states = machineStates(dataset, { plantId: null, shiftId: null, date: order.productionDate });
  const alerts = alertsForOrder(dataset.alerts, order.id);
  const recorded = order.status === "Delayed" ? delayReasonEntry(order) : undefined;
  const orderContext: GlobalFilters = { plantId: order.plantId, shiftId: order.shiftId, date: order.productionDate };

  return (
    <>
      {/* Context: shown, never silently switched. */}
      <div className="flex flex-col gap-2">
        <p className="text-caption text-on-surface-secondary">
          Context preserved: <span className="text-on-surface">{describeFilters(filters)}</span>
        </p>
        {outsideContext(order, filters) ? (
          <p role="note" className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-btn border border-warning-border bg-warning-bg p-3 text-body text-on-surface">
            <Icon name="info" size={20} className="shrink-0 text-warning" />
            <span className="min-w-0 flex-1">
              {order.id} belongs to {describeFilters(orderContext)}, outside your current filters. Details below are the order&apos;s own.
            </span>
            <Link href={hrefWithGlobalFilters(pathname, orderContext)} className="inline-flex min-h-11 items-center text-label text-primary hover:underline">
              Switch filters to this context
            </Link>
          </p>
        ) : null}
      </div>

      <Card as="section" aria-label="Order overview">
        <dl className="grid gap-6 sm:grid-cols-2 xl:grid-cols-4">
          <Field label="Status & priority">
            <span className="flex flex-wrap items-center gap-1">
              <StatusBadge kind="order" value={order.status} />
              <StatusBadge kind="priority" value={order.priority} />
            </span>
            {order.status === "Complete" ? <span className="mt-1 block text-caption text-on-surface-secondary">Complete is final.</span> : null}
          </Field>
          <Field label="Location & operator">
            <span className="block text-label">
              {plantLabel(order.plantId)} · Line <span className="font-mono text-mono">{order.lineId}</span>
            </span>
            <span className="block text-caption text-on-surface-secondary">
              Operator: {order.operator} · {shiftLabel(order.shiftId, true)}
            </span>
          </Field>
          <Field label="Progress">
            <span className="block text-card">
              {order.completedUnits} of {order.targetUnits} units ({formatPercent(pct, 0)})
            </span>
            <OrderProgress order={order} overdue={overdue} className="mt-2" />
            <span className="mt-1 block text-caption text-on-surface-secondary">Includes {order.rejectedUnits} rejected</span>
          </Field>
          <Field label="Due date">
            <span className="block font-mono text-mono">{formatDateTime(order.dueAt, true)} IST</span>
            {overdue ? (
              <span className="mt-1 flex flex-wrap items-center gap-1">
                <StatusBadge kind="overdue" />
                <span className="text-caption text-on-surface-secondary">as of {formatTime(reference.at)} demo time</span>
              </span>
            ) : null}
          </Field>
        </dl>
      </Card>

      <div className="grid min-w-0 items-start gap-6 xl:grid-cols-12">
        {order.status === "Delayed" ? (
          <Card as="section" aria-labelledby="delay-title" tone="critical" className="flex flex-col gap-2 xl:col-span-7">
            <SectionHeader
              id="delay-title"
              title="Current Delay Reason"
              action={
                <Button size="sm" variant="ghost" icon="arrowForward" iconPosition="end" onClick={() => openDialog("reason")}>
                  Edit Delay Reason
                </Button>
              }
            />
            <p className="text-card text-critical">{order.delayReason}</p>
            {recorded ? (
              <p className="text-body text-on-surface-secondary">
                Recorded by {recorded.actor} · {formatDateTime(recorded.timestamp)}
              </p>
            ) : null}
          </Card>
        ) : null}

        <Card as="section" aria-labelledby="related-title" className={cx("flex flex-col gap-4", order.status === "Delayed" ? "xl:col-span-5" : "xl:col-span-12")}>
          <SectionHeader id="related-title" title="Related Machines & Alerts" level={2} />
          {machines.length === 0 ? (
            <p className="text-body text-on-surface-secondary">No machine snapshot on {formatCalendarDate(order.productionDate, "medium")} names this order.</p>
          ) : (
            <ul className="flex flex-col gap-3">
              {machines.map((snapshot) => {
                const machine = states.find((s) => s.machine.id === snapshot.machineId)?.machine;
                const fault = snapshot.status === "Fault";
                return (
                  <li
                    key={snapshot.machineId}
                    className={cx("flex flex-wrap items-center justify-between gap-3 rounded-card border p-3", fault ? "border-critical-border bg-critical-bg/60" : "border-border")}
                  >
                    <div className="min-w-0">
                      <p className="font-mono text-mono text-on-surface">
                        {snapshot.machineId} · {machine?.name}
                      </p>
                      <p className="flex flex-wrap items-center gap-2 text-caption text-on-surface-secondary">
                        <StatusBadge kind="machine" value={snapshot.status} />
                        {shiftLabel(snapshot.shiftId)} snapshot · {formatTime(snapshot.observedAt)}
                      </p>
                    </div>
                    <Button
                      size="sm"
                      variant={fault ? "primary" : "secondary"}
                      aria-haspopup="dialog"
                      onClick={() => machineDrawer.open(snapshot.machineId)}
                    >
                      Inspect {snapshot.machineId}
                    </Button>
                  </li>
                );
              })}
            </ul>
          )}
          {alerts.length > 0 ? (
            <ul className="flex flex-col gap-2 border-t border-border pt-3" aria-label="Related alerts">
              {alerts.map((alert) => (
                <li key={alert.id} className="flex flex-wrap items-center justify-between gap-2">
                  <span className="flex min-w-0 flex-wrap items-center gap-2">
                    <span className="font-mono text-mono">{alert.id}</span>
                    <StatusBadge kind="severity" value={alert.severity} />
                    <StatusBadge kind="acknowledgement" value={alert.acknowledged ? "Acknowledged" : "Unacknowledged"} severity={alert.severity} />
                  </span>
                  <Link
                    href={hrefWithGlobalFilters(routes.alerts, filters, { [QUERY.alert]: alert.id })}
                    className="inline-flex min-h-11 items-center gap-1 text-label text-primary hover:underline"
                  >
                    View {alert.id}
                    <Icon name="arrowForward" size={18} />
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-body text-on-surface-secondary">No alerts reference this order.</p>
          )}
        </Card>
      </div>

      <div className="grid min-w-0 gap-6 lg:grid-cols-2 xl:grid-cols-3">
        <Card as="section" aria-labelledby="ops-title" className="flex flex-col gap-4">
          <SectionHeader id="ops-title" title="Operation Sequence" />
          <ol className="flex flex-col gap-3">
            {[...order.operations]
              .sort((a, b) => a.sequence - b.sequence)
              .map((operation) => (
                <li
                  key={operation.sequence}
                  className={cx(
                    "flex items-center justify-between gap-3 rounded-card border p-3",
                    operation.status === "Complete" || operation.status === "Running"
                      ? "border-running-border bg-running-bg"
                      : operation.status === "Paused"
                        ? "border-critical-border bg-critical-bg"
                        : "border-border bg-surface-subtle",
                  )}
                >
                  <span className="text-label text-on-surface">
                    {operation.sequence}. {operation.name}
                  </span>
                  <StatusBadge kind="operation" value={operation.status} className="shrink-0" />
                </li>
              ))}
          </ol>
          <p className="text-caption text-on-surface-secondary">Recorded steps from the order data; status updates don&apos;t change them.</p>
        </Card>

        <Card as="section" aria-labelledby="quality-title" className="flex flex-col gap-4">
          <SectionHeader id="quality-title" title="Quality Information" />
          <dl className="flex flex-col gap-3">
            {[
              { label: "Inspected Units", value: order.qualityChecks.inspectedUnits, classes: "border-border bg-surface-subtle text-on-surface" },
              { label: "Passed Units", value: order.qualityChecks.passedUnits, classes: "border-running-border bg-running-bg text-running" },
              { label: "Rejected Units", value: order.qualityChecks.rejectedUnits, classes: "border-critical-border bg-critical-bg text-critical" },
            ].map((row) => (
              <div key={row.label} className={cx("flex items-center justify-between rounded-card border px-4 py-3", row.classes)}>
                <dt className="text-label">{row.label}</dt>
                <dd className="font-mono text-mono tabular">{row.value}</dd>
              </div>
            ))}
          </dl>
          <p className="text-body text-on-surface-secondary">Result: {order.qualityChecks.result}</p>
        </Card>

        <Card as="section" aria-labelledby="activity-title" className="flex flex-col gap-4 lg:col-span-2 xl:col-span-1">
          <SectionHeader id="activity-title" title="Activity History" description="Newest first" />
          <ol className="flex flex-col gap-4 border-l-2 border-border pl-4">
            {activityNewestFirst(order).map((entry, index) => (
              <li key={`${entry.timestamp}-${index}`} className="flex flex-col gap-0.5">
                <span className="font-mono text-mono text-on-surface-secondary">{entryTime(entry, order)} IST</span>
                <span className="text-label text-on-surface">{entry.action}</span>
                <span className="text-caption text-on-surface-secondary">By {entry.actor}</span>
                {entry.reason ? <span className="text-caption text-on-surface">Reason: {entry.reason}</span> : null}
                {entry.previousReason ? <span className="text-caption text-on-surface-secondary">Previous reason: {entry.previousReason}</span> : null}
              </li>
            ))}
          </ol>
        </Card>
      </div>

      {/* Phones: the header has no room for actions, so they sit in a bar above the bottom navigation. */}
      <div className="sticky bottom-[calc(var(--spacing-bottom-nav)+env(safe-area-inset-bottom))] z-10 -mx-4 border-t border-border bg-surface px-4 py-3 md:hidden">
        <WorkOrderActions stretch />
      </div>

      <MachineInspectionDrawer
        machineId={machineDrawer.value}
        dataset={dataset}
        filters={{ ...filters, date: order.productionDate }}
        onClose={machineDrawer.close}
      />
    </>
  );
}
