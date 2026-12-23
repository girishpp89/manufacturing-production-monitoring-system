"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { StatusBadge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { useRetainedValue } from "@/hooks/useRetainedValue";
import { Dialog } from "@/components/ui/Dialog";
import { Icon } from "@/components/ui/Icon";
import { hrefWithGlobalFilters, plantLabel, shiftLabel, type GlobalFilters } from "@/lib/filters";
import { QUERY, routes } from "@/lib/routes";
import type { Dataset } from "@/types/domain";
import { formatCalendarDate, formatDateTime, formatTime } from "@/utils/format";
import { contextReference, isOverdue, machineStates } from "@/utils/kpi";
import { alertsForMachine } from "@/utils/machines";

interface MachineInspectionDrawerProps {
  /** Machine ID from the URL (?machine=), or null when closed. */
  machineId: string | null;
  dataset: Dataset;
  filters: GlobalFilters;
  onClose: () => void;
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col gap-1">
      <dt className="text-caption text-on-surface-secondary">{label}</dt>
      <dd className="text-body text-on-surface">{children}</dd>
    </div>
  );
}

function SectionTitle({ children }: { children: ReactNode }) {
  return <h3 className="text-label text-on-surface">{children}</h3>;
}

/**
 * Read-only machine inspection, shared by the dashboard schematic and the machine list.
 * Shows the snapshot used for the selected date/shift. If the machine is
 * outside the plant filter, its own plant is shown and labelled, never silently switched.
 */
export function MachineInspectionDrawer({ machineId, dataset, filters, onClose }: MachineInspectionDrawerProps) {
  const open = machineId !== null;
  // Keeps the last machine shown while the drawer slides out after closing.
  const shownId = useRetainedValue(machineId);
  // Ignore the plant filter so a linked machine from another plant still resolves.
  const state = shownId ? machineStates(dataset, { ...filters, plantId: null }).find((s) => s.machine.id === shownId) : undefined;

  if (open && !state) {
    return (
      <Dialog open onClose={onClose} placement="side" title="Machine not found" footer={<Button onClick={onClose}>Close</Button>}>
        <p className="text-body text-on-surface">
          There is no machine <span className="font-mono text-mono">{machineId}</span> in the demo data. The link may be mistyped.
        </p>
      </Dialog>
    );
  }

  const machine = state?.machine;
  const snapshot = state?.snapshot ?? null;
  const outsidePlantFilter = machine && filters.plantId !== null && machine.plantId !== filters.plantId;
  const relatedOrder = snapshot?.relatedWorkOrderId ? dataset.workOrders.find((o) => o.id === snapshot.relatedWorkOrderId) : undefined;
  const orderReference = relatedOrder ? contextReference(dataset, { date: relatedOrder.productionDate, shiftId: null }) : null;
  const alerts = machine ? alertsForMachine(dataset.alerts, machine.id, filters.date) : [];

  return (
    <Dialog
      open={open}
      onClose={onClose}
      placement="side"
      title={machine?.name ?? ""}
      eyebrow={
        machine ? (
          <span className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-mono text-on-surface-secondary">{machine.id}</span>
            {snapshot ? <StatusBadge kind="machine" value={snapshot.status} /> : <StatusBadge kind="severity" value="Info" />}
          </span>
        ) : null
      }
      description={machine ? `${plantLabel(machine.plantId)} · Line ${machine.lineId}` : undefined}
      footer={
        <div className="flex justify-end">
          <Button onClick={onClose}>Close</Button>
        </div>
      }
    >
      {machine ? (
        <div className="flex flex-col gap-6">
          {outsidePlantFilter ? (
            <p role="note" className="flex gap-2 rounded-btn border border-warning-border bg-warning-bg p-3 text-body text-on-surface">
              <Icon name="info" size={20} className="mt-px shrink-0 text-warning" />
              <span>
                {machine.id} is in {plantLabel(machine.plantId)}. Your filter shows {plantLabel(filters.plantId)}; the details below are for{" "}
                {plantLabel(machine.plantId)}.
              </span>
            </p>
          ) : null}

          <section className="flex flex-col gap-3">
            <SectionTitle>Condition</SectionTitle>
            {snapshot ? (
              <dl className="grid gap-4 sm:grid-cols-2">
                <Field label="Status">{snapshot.status}</Field>
                <Field label="Condition notes">{snapshot.conditionNotes}</Field>
                <Field label="Last updated">
                  <span className="font-mono text-mono">{formatDateTime(snapshot.observedAt, true)}</span>
                </Field>
                <Field label="Snapshot">
                  {shiftLabel(snapshot.shiftId, true)}
                  {filters.shiftId === null ? " (latest of the day)" : ""}
                </Field>
              </dl>
            ) : (
              <p className="text-body text-on-surface-secondary">
                No snapshot was recorded for this machine on {formatCalendarDate(filters.date)}
                {filters.shiftId ? ` in ${shiftLabel(filters.shiftId)}` : ""}. Its status is unknown, not idle.
              </p>
            )}
          </section>

          <section className="flex flex-col gap-3">
            <SectionTitle>Related work order</SectionTitle>
            {relatedOrder && orderReference ? (
              <div className="flex flex-col gap-2 rounded-card border border-border p-4">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-mono text-on-surface">{relatedOrder.id}</span>
                  <StatusBadge kind="order" value={relatedOrder.status} />
                  {isOverdue(relatedOrder, orderReference.epoch) ? <StatusBadge kind="overdue" /> : null}
                </div>
                <p className="text-label text-on-surface">{relatedOrder.product}</p>
                <p className="text-caption text-on-surface-secondary">
                  {relatedOrder.completedUnits}/{relatedOrder.targetUnits} units · {shiftLabel(relatedOrder.shiftId)} · due{" "}
                  {formatDateTime(relatedOrder.dueAt)}
                  {relatedOrder.delayReason ? ` · ${relatedOrder.delayReason}` : ""}
                </p>
                <Link
                  href={hrefWithGlobalFilters(routes.workOrder(relatedOrder.id), filters)}
                  className="inline-flex min-h-11 items-center gap-1 self-start text-label text-primary hover:underline"
                >
                  Open {relatedOrder.id}
                  <Icon name="arrowForward" size={18} />
                </Link>
              </div>
            ) : (
              <p className="text-body text-on-surface-secondary">No work order is linked to this machine in this snapshot.</p>
            )}
          </section>

          <section className="flex flex-col gap-3">
            <SectionTitle>Alerts on {formatCalendarDate(filters.date, "medium")}</SectionTitle>
            {alerts.length > 0 ? (
              <ul className="flex flex-col gap-2">
                {alerts.map((alert) => (
                  <li key={alert.id} className="flex flex-col gap-2 rounded-card border border-border p-4">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-mono text-on-surface">{alert.id}</span>
                      <StatusBadge kind="severity" value={alert.severity} />
                      <StatusBadge kind="acknowledgement" value={alert.acknowledged ? "Acknowledged" : "Unacknowledged"} severity={alert.severity} />
                    </div>
                    <p className="text-body text-on-surface">{alert.message}</p>
                    <p className="font-mono text-mono text-on-surface-secondary">
                      {formatTime(alert.timestamp)} · {shiftLabel(alert.shiftId)}
                    </p>
                    <Link
                      href={hrefWithGlobalFilters(routes.alerts, filters, { [QUERY.alert]: alert.id })}
                      className="inline-flex min-h-11 items-center gap-1 self-start text-label text-primary hover:underline"
                    >
                      View {alert.id} in Alerts
                      <Icon name="arrowForward" size={18} />
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-body text-on-surface-secondary">No alerts reference this machine on this date.</p>
            )}
          </section>

          <p className="flex gap-2 text-caption text-on-surface-secondary">
            <Icon name="info" size={16} className="mt-px shrink-0" />
            Monitoring only. ProdMon OS shows recorded machine state; it does not control machines.
          </p>
        </div>
      ) : null}
    </Dialog>
  );
}
