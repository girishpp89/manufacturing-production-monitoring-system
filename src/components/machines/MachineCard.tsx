import { StatusBadge } from "@/components/ui/Badge";
import { Icon } from "@/components/ui/Icon";
import { cx } from "@/lib/cx";
import { plantLabel } from "@/lib/filters";
import type { Alert } from "@/types/domain";
import type { MachineState } from "@/utils/kpi";

interface MachineCardProps {
  state: MachineState;
  /** Alerts raised against this machine on the selected date. */
  alerts: readonly Alert[];
  /** True while this machine's inspection drawer is open. */
  selected: boolean;
  onInspect: (machineId: string) => void;
}

/**
 * One machine in the list. The single interactive element is the Inspect button; its
 * ::after overlay stretches over the card, so a tap anywhere on the card opens the drawer
 * without nesting interactive elements. Fault gets a 2px critical border, Maintenance a
 * warning border; the status badge (icon + text) carries the meaning, not the colour.
 */
export function MachineCard({ state, alerts, selected, onInspect }: MachineCardProps) {
  const { machine, snapshot } = state;
  const status = snapshot?.status ?? null;
  const fault = status === "Fault";
  const references = [
    snapshot?.relatedWorkOrderId ? `Order ${snapshot.relatedWorkOrderId}` : null,
    ...alerts.map((alert) => `Alert ${alert.id}${alert.acknowledged ? " (acknowledged)" : ""}`),
  ].filter((text): text is string => text !== null);

  return (
    <li
      data-machine-id={machine.id}
      data-selected={selected || undefined}
      className={cx(
        "relative flex min-w-0 flex-col gap-3 rounded-card border bg-surface p-4 shadow-card md:p-5",
        "has-[button:focus-visible]:ring-2 has-[button:focus-visible]:ring-primary has-[button:focus-visible]:ring-offset-2",
        fault ? "border-2 border-critical" : status === "Maintenance" ? "border-warning-border" : "border-border",
        selected && "ring-2 ring-primary ring-offset-2",
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className={cx("font-mono text-mono", fault ? "text-critical" : "text-on-surface-secondary")}>{machine.id}</p>
          <h3 className="text-card text-on-surface">{machine.name}</h3>
        </div>
        {status ? (
          <StatusBadge kind="machine" value={status} className="shrink-0" />
        ) : (
          <span className="inline-flex shrink-0 items-center gap-1 rounded-badge border border-dashed border-border-input px-2 py-0.5 text-caption font-medium text-on-surface-secondary">
            <Icon name="info" size={14} />
            No data
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col gap-1">
        <p className="text-body text-on-surface">
          {snapshot ? snapshot.conditionNotes : "No snapshot recorded for this date and shift. Status unknown, not idle."}
        </p>
        {references.length > 0 ? (
          <p className={cx("font-mono text-mono break-words", fault ? "text-critical" : "text-on-surface-secondary")}>
            {references.join(" · ")}
          </p>
        ) : null}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 border-t border-border pt-3">
        <p className="text-caption text-on-surface-secondary">
          {plantLabel(machine.plantId)} · Line {machine.lineId}
        </p>
        <button
          type="button"
          aria-haspopup="dialog"
          onClick={() => onInspect(machine.id)}
          className="inline-flex min-h-11 items-center gap-1 rounded-btn text-label text-primary after:absolute after:inset-0 after:rounded-card after:content-[''] hover:underline"
        >
          {fault ? "Inspect Fault" : "Inspect"}{" "}
          <span className="sr-only">
            {machine.id} {machine.name}
          </span>
          <Icon name="arrowForward" size={18} />
        </button>
      </div>
    </li>
  );
}
