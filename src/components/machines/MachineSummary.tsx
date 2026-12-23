import { KpiCard, KpiGrid } from "@/components/ui/KpiCard";
import type { MachineStatus } from "@/types/status";
import { formatNumber, formatPercent } from "@/utils/format";
import type { Availability, MachineState } from "@/utils/kpi";

interface MachineSummaryProps {
  states: readonly MachineState[];
  availability: Availability;
}

/** "M01, M02, M06" or "None". */
function idsWith(states: readonly MachineState[], status: MachineStatus): string {
  const ids = states.filter((s) => s.snapshot?.status === status).map((s) => s.machine.id);
  return ids.length > 0 ? ids.join(", ") : "None";
}

/**
 * Availability and per-status counts for the machines in scope (Plant / Shift / Date).
 * Desktop and tablet show Running, Idle, Fault and Maintenance separately; phones merge
 * Maintenance and Idle into one card, as in the approved mobile frame. Hidden cards use
 * display:none, so screen readers get the same set the screen shows. No card is interactive,
 * so the visual reordering on phones does not change the focus order.
 */
export function MachineSummary({ states, availability: a }: MachineSummaryProps) {
  const pct = a.availabilityPct === null ? "N/A" : formatPercent(a.availabilityPct);
  const { Running: running, Idle: idle, Fault: fault, Maintenance: maintenance } = a.byStatus;

  return (
    <KpiGrid label="Machine summary" className="grid-cols-1 min-[360px]:grid-cols-2 md:grid-cols-3 xl:grid-cols-5">
      <KpiCard
        variant="tinted"
        className="order-1"
        label="Availability"
        value={a.observed === 0 ? "N/A" : `${formatNumber(a.available)}/${formatNumber(a.observed)}`}
        context={
          <>
            <span className="font-mono text-mono text-primary">{pct} available</span>
            {a.unobserved > 0 ? ` · ${a.unobserved} without data` : null}
          </>
        }
      />
      <KpiCard
        variant="tinted"
        className="order-3 md:order-2"
        label="Running"
        icon="playCircle"
        tone={running > 0 ? "running" : "default"}
        value={formatNumber(running)}
        context={idsWith(states, "Running")}
      />
      <KpiCard
        variant="tinted"
        className="max-md:hidden md:order-3"
        label="Idle"
        icon="pauseCircle"
        tone={idle > 0 ? "idle" : "default"}
        value={formatNumber(idle)}
        context={idsWith(states, "Idle")}
      />
      <KpiCard
        variant="tinted"
        className="order-2 md:order-4"
        label="Fault"
        icon="error"
        tone={fault > 0 ? "critical" : "default"}
        value={formatNumber(fault)}
        context={fault > 0 ? `${idsWith(states, "Fault")} · action required` : "None"}
      />
      <KpiCard
        variant="tinted"
        className="max-md:hidden md:order-5"
        label="Maintenance"
        icon="build"
        tone={maintenance > 0 ? "warning" : "default"}
        value={formatNumber(maintenance)}
        context={idsWith(states, "Maintenance")}
      />
      <KpiCard
        variant="tinted"
        className="order-4 md:hidden"
        label="Maint. & Idle"
        icon="build"
        tone={maintenance + idle > 0 ? "warning" : "default"}
        value={formatNumber(maintenance + idle)}
        context={`${maintenance} Maint. · ${idle} Idle`}
      />
    </KpiGrid>
  );
}
