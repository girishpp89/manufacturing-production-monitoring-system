import { StatusBadge } from "@/components/ui/Badge";
import { Icon } from "@/components/ui/Icon";
import { DEFAULT_FILTERS } from "@/lib/filters";
import { seed } from "@/lib/seed";
import { machineStatusVisual } from "@/lib/status";
import { MACHINE_STATUSES, type MachineStatus } from "@/types/status";
import { formatDateTime, formatPercent } from "@/utils/format";
import { computeKpis, machineStates } from "@/utils/kpi";

/*
 * Left panel of the login page: a headline and a small "product preview", made of two flat
 * cards that echo the console itself. The floor-availability card shows one segment per
 * machine, grouped by plant. The exception card shows the first machine in Fault, with its
 * linked work order. Every value comes from the demo dataset for the default context through
 * the dashboard's selectors, so nothing is invented. Server component: no client JavaScript.
 */

const kpis = computeKpis(seed, DEFAULT_FILTERS);
const states = machineStates(seed, DEFAULT_FILTERS);
const referenceLabel = `${formatDateTime(kpis.reference.at, true)} IST`;

const segmentClass: Record<MachineStatus, string> = {
  Running: "bg-running",
  Idle: "bg-idle-border",
  Maintenance: "bg-warning",
  Fault: "bg-critical",
};
const iconClass: Record<MachineStatus, string> = {
  Running: "text-running",
  Idle: "text-idle",
  Maintenance: "text-warning",
  Fault: "text-critical",
};

/** Decorative dot grid: an SVG pattern, flat and low contrast (no gradients). */
function DotGrid() {
  return (
    <svg aria-hidden="true" className="pointer-events-none absolute inset-0 h-full w-full text-white opacity-[0.09]">
      <defs>
        <pattern id="login-dot-grid" width="24" height="24" patternUnits="userSpaceOnUse">
          <circle cx="2" cy="2" r="1.25" fill="currentColor" />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill="url(#login-dot-grid)" />
    </svg>
  );
}

function AvailabilityCard() {
  const { available, observed, byStatus, availabilityPct } = kpis.machines;
  const plants = seed.plants.map((plant) => ({ plant, machines: states.filter((s) => s.machine.plantId === plant.id) }));

  return (
    <div className="rounded-card border border-white/10 bg-surface p-5 text-on-surface shadow-overlay">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-caption text-on-surface-muted">Machine availability</p>
          <p className="mt-1 text-[2rem] leading-10 font-bold tabular-nums">
            {available}
            <span className="text-section font-semibold text-on-surface-muted">/{observed}</span>
          </p>
        </div>
        <span className="rounded-badge bg-primary-container px-2 py-1 text-caption font-medium text-on-primary-container tabular-nums">
          {formatPercent(availabilityPct)}
        </span>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-4" aria-hidden="true">
        {plants.map(({ plant, machines }) => (
          <div key={plant.id} className="min-w-0">
            <p className="text-caption font-medium text-on-surface-secondary">{plant.name}</p>
            <div className="mt-2 flex gap-1">
              {machines.map(({ machine, snapshot }) => {
                const status = snapshot?.status;
                const visual = status ? machineStatusVisual[status] : null;
                return (
                  <div key={machine.id} className="flex min-w-0 flex-1 flex-col gap-1.5">
                    <span className={`h-2 rounded-full ${status ? segmentClass[status] : "bg-border"}`} />
                    <span className="flex items-center gap-0.5">
                      {visual?.icon && status ? <Icon name={visual.icon} size={12} className={iconClass[status]} /> : null}
                      <span className="font-mono text-[0.6875rem] leading-4 font-medium text-on-surface-secondary">{machine.id}</span>
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      <p className="mt-4 border-t border-border pt-3 text-caption text-on-surface-secondary">
        {MACHINE_STATUSES.filter((status) => byStatus[status] > 0)
          .map((status) => `${byStatus[status]} ${machineStatusVisual[status].label}`)
          .join(" · ")}
      </p>
    </div>
  );
}

function ExceptionCard() {
  const fault = states.find((s) => s.snapshot?.status === "Fault");
  if (!fault?.snapshot) return null;
  const plant = seed.plants.find((p) => p.id === fault.machine.plantId);
  const orderId = fault.snapshot.relatedWorkOrderId;

  return (
    <div className="relative -mt-5 ml-auto flex w-[88%] items-start gap-3 rounded-card border border-critical-border border-l-4 border-l-critical bg-surface p-4 text-on-surface shadow-overlay">
      <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-critical-bg text-critical">
        <Icon name="error" size={20} />
      </span>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <p className="text-label font-semibold">
            <span className="font-mono">{fault.machine.id}</span> · {fault.machine.name}
          </p>
          <StatusBadge kind="machine" value="Fault" />
        </div>
        <p className="mt-1 text-caption text-on-surface-secondary">
          {plant?.name} · Line {fault.machine.lineId}
          {orderId ? (
            <>
              {" · linked "}
              <span className="font-mono font-medium text-on-surface">{orderId}</span>
            </>
          ) : null}
        </p>
      </div>
    </div>
  );
}

function ProductPreview() {
  const byStatus = kpis.machines.byStatus;
  const summary =
    `Demo snapshot, ${referenceLabel}: ${kpis.machines.available} of ${kpis.machines.observed} machines available; ` +
    `${byStatus.Running} running, ${byStatus.Idle} idle, ${byStatus.Maintenance} in maintenance, ${byStatus.Fault} fault.`;
  return (
    <figure className="hidden w-full max-w-[24rem] flex-col gap-4 lg:flex">
      <p className="sr-only">{summary}</p>
      <div aria-hidden="true" className="flex flex-col">
        <AvailabilityCard />
        <ExceptionCard />
      </div>
      <figcaption className="flex items-center gap-2 text-caption text-primary-container">
        <span className="size-1.5 rounded-full bg-primary-container" aria-hidden="true" />
        Demo snapshot · {referenceLabel}
      </figcaption>
    </figure>
  );
}

export function LoginShowcase() {
  return (
    <div className="relative flex flex-col overflow-hidden bg-on-primary-container px-6 pt-6 pb-10 text-white lg:p-12 lg:pr-20">
      <DotGrid />
      <div className="relative flex flex-1 flex-col gap-2 lg:justify-between lg:gap-10">
        <div className="flex flex-col gap-2 lg:gap-5">
          <p className="text-label text-primary-container lg:w-fit lg:rounded-full lg:border lg:border-white/20 lg:px-3 lg:py-1">
            Production monitoring for shift supervisors
          </p>
          <p className="text-section lg:text-[2.75rem] lg:leading-[3.25rem] lg:font-bold lg:tracking-tight">
            Every shift, <span className="text-primary-container">at a glance.</span>
          </p>
          <p className="hidden max-w-sm text-body text-primary-container lg:block">
            Exceptions first: shortfalls, overdue orders and machine faults.
          </p>
        </div>
        <ProductPreview />
      </div>
    </div>
  );
}
