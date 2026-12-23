import { iconPaths } from "@/components/ui/icon-paths";
import { DEFAULT_FILTERS, describeFilters } from "@/lib/filters";
import { seed } from "@/lib/seed";
import { machineStatusVisual } from "@/lib/status";
import type { MachineStatus } from "@/types/status";
import { formatDateTime, formatPercent } from "@/utils/format";
import { computeKpis, machineStates, type MachineState } from "@/utils/kpi";

/*
 * Left panel of the login page: an original SVG floor schematic plus three stat cards.
 * Everything is derived from the demo dataset for the default context (All Plants · All
 * Shifts · 22 Dec 2026) with the same selectors as the dashboard, so no figure is invented.
 * Server component: it renders once at build time and ships no JavaScript.
 */

const kpis = computeKpis(seed, DEFAULT_FILTERS);
const states = machineStates(seed, DEFAULT_FILTERS);
const context = describeFilters(DEFAULT_FILTERS, "long");
/** "All Plants · All Shifts" (the snapshot time below already carries the date). */
const scope = context.split(" · ").slice(0, 2).join(" · ");

const statusStroke: Record<MachineStatus, string> = {
  Running: "var(--color-running)",
  Idle: "var(--color-idle)",
  Maintenance: "var(--color-warning)",
  Fault: "var(--color-critical)",
};
const statusFill: Record<MachineStatus, string> = {
  Running: "var(--color-running-bg)",
  Idle: "var(--color-idle-bg)",
  Maintenance: "var(--color-warning-bg)",
  Fault: "var(--color-critical-bg)",
};

const TILE_W = 104;
const TILE_H = 50;
const GAP = 12;
const PLANT_W = 2 * TILE_W + GAP + 32;

function MachineTile({ state, x, y }: { state: MachineState; x: number; y: number }) {
  const status = state.snapshot?.status;
  const visual = status ? machineStatusVisual[status] : null;
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect
        width={TILE_W}
        height={TILE_H}
        rx={8}
        fill={status ? statusFill[status] : "var(--color-surface)"}
        stroke={status ? statusStroke[status] : "var(--color-border-strong)"}
        strokeWidth={status === "Fault" ? 2.5 : 1.5}
        strokeDasharray={status === "Idle" ? "5 3" : status ? undefined : "2 3"}
      />
      <text x={10} y={20} className="font-mono" fontSize={12} fontWeight={600} fill="var(--color-on-surface)">
        {state.machine.id}
      </text>
      <text x={10} y={38} fontSize={10.5} fontWeight={600} fill={status ? statusStroke[status] : "var(--color-on-surface-secondary)"}>
        {visual ? visual.label.toUpperCase() : "NO DATA"}
      </text>
      {visual?.icon && status ? (
        <svg x={TILE_W - 26} y={8} width={18} height={18} viewBox="0 -960 960 960" fill={statusStroke[status]}>
          <path d={iconPaths[visual.icon]} />
        </svg>
      ) : null}
    </g>
  );
}

function FloorSchematic() {
  // One column per plant, one row per line, machines left to right in data order.
  const plants = seed.plants.map((plant) => ({
    plant,
    lines: seed.lines
      .filter((line) => line.plantId === plant.id)
      .map((line) => ({ line, machines: states.filter((state) => state.machine.lineId === line.id) })),
  }));
  const rows = Math.max(...plants.map((p) => p.lines.length));
  const rowH = TILE_H + 34;
  const height = 44 + rows * rowH + 8;
  const width = plants.length * PLANT_W + (plants.length - 1) * 16;

  const byStatus = kpis.machines.byStatus;
  const summary =
    `Floor schematic, ${context}: ${states.length} machines — ` +
    `${byStatus.Running} running, ${byStatus.Idle} idle, ${byStatus.Maintenance} in maintenance, ${byStatus.Fault} fault` +
    (byStatus.Fault > 0
      ? ` (${states.filter((s) => s.snapshot?.status === "Fault").map((s) => s.machine.id).join(", ")})`
      : "") +
    ".";

  return (
    <svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label={summary} className="h-auto w-full max-w-[34rem]">
      {plants.map(({ plant, lines }, plantIndex) => {
        const px = plantIndex * (PLANT_W + 16);
        return (
          <g key={plant.id} transform={`translate(${px} 0)`}>
            <rect width={PLANT_W} height={height} rx={12} fill="var(--color-white)" fillOpacity={0.06} stroke="var(--color-white)" strokeOpacity={0.28} />
            <text x={16} y={26} fontSize={13} fontWeight={600} fill="var(--color-white)">
              {plant.name}
            </text>
            {lines.map(({ line, machines }, lineIndex) => {
              const y = 44 + lineIndex * rowH;
              return (
                <g key={line.id}>
                  <text x={16} y={y + 8} className="font-mono" fontSize={10} fill="var(--color-primary-container)">
                    LINE {line.id}
                  </text>
                  {/* Conveyor between the stations of the line. */}
                  <line x1={16} x2={PLANT_W - 16} y1={y + 16 + TILE_H / 2} y2={y + 16 + TILE_H / 2} stroke="var(--color-white)" strokeOpacity={0.35} strokeDasharray="4 4" />
                  {machines.map((state, i) => (
                    <MachineTile key={state.machine.id} state={state} x={16 + i * (TILE_W + GAP)} y={y + 16} />
                  ))}
                </g>
              );
            })}
          </g>
        );
      })}
    </svg>
  );
}

function StatCard({ label, value, detail }: { label: string; value: string; detail: string }) {
  return (
    <div className="flex min-w-0 flex-col gap-1 rounded-card border border-white/25 bg-primary p-4">
      <dt className="text-caption text-primary-container">{label}</dt>
      <dd className="text-kpi-compact text-white tabular">{value}</dd>
      <dd className="text-caption break-words text-white">{detail}</dd>
    </div>
  );
}

export function LoginShowcase() {
  const { machines, production, overdueOrderIds } = kpis;
  const fault = states.filter((s) => s.snapshot?.status === "Fault").map((s) => s.machine.id);
  return (
    <div className="flex flex-col gap-8 bg-on-primary-container px-6 py-8 text-white lg:justify-center lg:gap-10 lg:px-10 lg:py-12">
      <div className="flex flex-col gap-3">
        <p className="text-label text-primary-container">Production monitoring for shift supervisors</p>
        <p className="text-[2rem] leading-10 font-bold tracking-tight lg:text-[2.75rem] lg:leading-[3.25rem]">Every shift, at a glance.</p>
        <p className="hidden max-w-md text-body text-white lg:block">
          Shortfalls, overdue orders, machine faults and alerts surface first, so you know what needs you now.
        </p>
      </div>

      <div className="hidden flex-col gap-6 lg:flex">
        <FloorSchematic />
        <dl className="grid grid-cols-3 gap-3">
          <StatCard
            label="Machine availability"
            value={`${machines.available}/${machines.observed}`}
            detail={fault.length > 0 ? `${fault.length} fault (${fault.join(", ")})` : "No faults"}
          />
          <StatCard label="Overdue orders" value={String(overdueOrderIds.length)} detail={overdueOrderIds.join(", ") || "None"} />
          <StatCard label="Target achievement" value={formatPercent(production.achievementPct)} detail={`${production.actual} of ${production.planned} units`} />
        </dl>
        <p className="text-caption text-primary-container">
          Demo snapshot · {scope} · {formatDateTime(kpis.reference.at, true)} IST · fictional data
        </p>
      </div>
    </div>
  );
}
