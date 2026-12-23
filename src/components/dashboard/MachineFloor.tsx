"use client";

import { useId, useRef, type KeyboardEvent } from "react";
import { Badge } from "@/components/ui/Badge";
import { iconPaths, type IconName } from "@/components/ui/icon-paths";
import { useElementWidth } from "@/hooks/useElementWidth";
import { cx } from "@/lib/cx";
import { machineStatusVisual } from "@/lib/status";
import type { Dataset, Line, Plant } from "@/types/domain";
import type { MachineStatus } from "@/types/status";
import { FLOOR, fitText, layoutPlantFloor, sortPlantsByExceptions, type FloorNode } from "@/utils/floor-layout";
import type { Availability, MachineState } from "@/utils/kpi";

/*
 * Original production-floor schematic: one SVG per plant (lines → machines), drawn from the
 * selected context's machine states. Status is shown by shape treatment (solid/dashed/dotted
 * border), icon and text label, never colour alone. Every machine node is a keyboard button
 * (Enter/Space) that opens the shared inspection drawer.
 */

interface NodeStyle {
  rect: string;
  dash?: string;
  strokeWidth: number;
  chip: string;
  chipText: string;
  badge: string;
  icon: IconName;
  label: string;
}

const nodeStyles: Record<MachineStatus | "NoData", NodeStyle> = {
  Fault: { rect: "fill-critical-bg stroke-critical", strokeWidth: 2.5, chip: "fill-critical", chipText: "fill-white", badge: "fill-critical", icon: "error", label: "Fault" },
  Maintenance: { rect: "fill-warning-bg stroke-warning", strokeWidth: 1.5, chip: "fill-warning", chipText: "fill-white", badge: "fill-warning", icon: "build", label: "Maintenance" },
  Idle: { rect: "fill-surface-subtle stroke-idle", dash: "6 4", strokeWidth: 1.5, chip: "fill-idle", chipText: "fill-white", badge: "fill-idle", icon: "pauseCircle", label: "Idle" },
  Running: { rect: "fill-running-bg stroke-running", strokeWidth: 1.5, chip: "fill-running", chipText: "fill-white", badge: "fill-running", icon: "playCircle", label: "Running" },
  NoData: { rect: "fill-surface stroke-border-input", dash: "2 4", strokeWidth: 1.5, chip: "fill-on-surface-secondary", chipText: "fill-white", badge: "fill-on-surface-secondary", icon: "info", label: "No data" },
};

function nodeDescription(state: MachineState, lineName: string): string {
  const { machine, snapshot } = state;
  if (!snapshot) return `${machine.id} ${machine.name}, no snapshot in this context, line ${lineName}. Open inspection.`;
  const related = snapshot.relatedWorkOrderId ? `, related order ${snapshot.relatedWorkOrderId}` : "";
  return `${machine.id} ${machine.name}, ${snapshot.status}: ${snapshot.conditionNotes}${related}, line ${lineName}. Open inspection.`;
}

interface MachineNodeProps {
  node: FloorNode;
  lineName: string;
  selected: boolean;
  onSelect: (machineId: string) => void;
}

function MachineNode({ node, lineName, selected, onSelect }: MachineNodeProps) {
  const { machine, snapshot } = node.state;
  const style = nodeStyles[snapshot?.status ?? "NoData"];
  const subtitle = snapshot
    ? [snapshot.relatedWorkOrderId, snapshot.conditionNotes].filter(Boolean).join(" · ")
    : "No snapshot in this context";
  const textWidth = node.width - 24;
  const chipWidth = style.label.length * 7.4 + 16;

  const onKeyDown = (event: KeyboardEvent<SVGGElement>) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      onSelect(machine.id);
    }
  };

  return (
    <g
      role="button"
      tabIndex={0}
      aria-label={nodeDescription(node.state, lineName)}
      aria-haspopup="dialog"
      data-machine-id={machine.id}
      className="group cursor-pointer focus:outline-none"
      transform={`translate(${node.x} ${node.y})`}
      onClick={() => onSelect(machine.id)}
      onKeyDown={onKeyDown}
    >
      {/* Focus / selection ring (2px primary, offset 3px). */}
      <rect
        x={-4}
        y={-4}
        width={node.width + 8}
        height={node.height + 8}
        rx={12}
        className={cx(
          "fill-none stroke-primary opacity-0 group-focus-visible:opacity-100",
          selected && "opacity-100",
        )}
        strokeWidth={selected ? 3 : 2}
      />
      <rect
        x={0}
        y={0}
        width={node.width}
        height={node.height}
        rx={8}
        className={cx(style.rect, "transition-[filter] group-hover:brightness-[0.97]")}
        strokeWidth={style.strokeWidth}
        strokeDasharray={style.dash}
      />
      <text x={12} y={24} className="fill-on-surface font-mono text-[12px] font-medium">
        {machine.id}
      </text>
      {/* Status icon disc, top right. */}
      <circle cx={node.width - 22} cy={20} r={11} className={style.badge} />
      <svg x={node.width - 31} y={11} width={18} height={18} viewBox="0 -960 960 960" aria-hidden="true">
        <path d={iconPaths[style.icon]} className="fill-white" />
      </svg>
      <text x={12} y={46} className="fill-on-surface text-[14px] font-semibold">
        {fitText(machine.name, textWidth - 24, 8)}
      </text>
      <text x={12} y={66} className="fill-on-surface-secondary text-[12px]">
        {fitText(subtitle, textWidth, 6.4)}
      </text>
      <rect x={12} y={76} width={chipWidth} height={16} rx={4} className={style.chip} />
      <text x={12 + chipWidth / 2} y={88} textAnchor="middle" className={cx(style.chipText, "text-[11px] font-bold tracking-wide")}>
        {style.label.toUpperCase()}
      </text>
    </g>
  );
}

interface PlantPanelProps {
  plant: Plant;
  lines: Line[];
  states: MachineState[];
  selectedId: string | null;
  onSelect: (machineId: string) => void;
}

function PlantPanel({ plant, lines, states, selectedId, onSelect }: PlantPanelProps) {
  const headingId = useId();
  const frameRef = useRef<HTMLDivElement>(null);
  const width = useElementWidth(frameRef);
  const faults = states.filter((s) => s.snapshot?.status === "Fault").length;
  const layout = width === null ? null : layoutPlantFloor(lines, states, width);

  return (
    <section
      aria-labelledby={headingId}
      className={cx("min-w-0 overflow-hidden rounded-card border", faults > 0 ? "border-critical-border" : "border-border")}
    >
      <header
        className={cx(
          "flex flex-wrap items-center justify-between gap-2 border-b px-4 py-3",
          faults > 0 ? "border-critical-border bg-critical-bg" : "border-border bg-surface-subtle",
        )}
      >
        <h3 id={headingId} className="text-label text-on-surface">
          {plant.name} — Floor Lines
        </h3>
        <span className="font-mono text-mono text-on-surface-secondary uppercase">
          {faults > 0 ? <span className="text-critical">{faults} fault · </span> : null}
          {states.length} {states.length === 1 ? "machine" : "machines"}
        </span>
      </header>
      <div ref={frameRef} className="min-w-0 bg-surface">
        {layout ? (
          <svg
            role="group"
            aria-label={`${plant.name} machines by line`}
            viewBox={`0 0 ${layout.width} ${layout.height}`}
            width="100%"
            height={layout.height}
            className="block overflow-visible"
          >
            {layout.lines.map(({ line, labelY, nodes, connectors }) => (
              <g key={line.id}>
                <text x={FLOOR.padX} y={labelY} className="fill-on-surface-secondary font-mono text-[11px] font-medium">
                  LINE {line.id}
                </text>
                <line x1={FLOOR.padX + 84} x2={layout.width - FLOOR.padX} y1={labelY - 4} y2={labelY - 4} className="stroke-border-strong" strokeWidth={1} />
                {connectors.map((c) => (
                  <line key={`${c.x1}-${c.y}`} x1={c.x1 + 4} x2={c.x2 - 4} y1={c.y} y2={c.y} className="stroke-on-surface-muted" strokeWidth={1.5} strokeDasharray="4 4" />
                ))}
                {nodes.map((node) => (
                  <MachineNode key={node.state.machine.id} node={node} lineName={line.id} selected={selectedId === node.state.machine.id} onSelect={onSelect} />
                ))}
              </g>
            ))}
          </svg>
        ) : (
          // Before measurement: reserve roughly the final height to avoid layout shift.
          <div style={{ height: lines.length * (FLOOR.lineLabel + FLOOR.nodeHeight + FLOOR.lineGap) }} />
        )}
      </div>
    </section>
  );
}

interface MachineFloorProps {
  dataset: Dataset;
  states: MachineState[];
  machines: Availability;
  selectedId: string | null;
  onSelect: (machineId: string) => void;
}

const legendOrder: MachineStatus[] = ["Fault", "Maintenance", "Idle", "Running"];

export function MachineFloor({ dataset, states, machines, selectedId, onSelect }: MachineFloorProps) {
  const plantIds = new Set(states.map((s) => s.machine.plantId));
  const plants = sortPlantsByExceptions(
    dataset.plants.filter((p) => plantIds.has(p.id)),
    states,
  );

  return (
    <div className="flex flex-col gap-4">
      <ul aria-label="Machine status counts" className="flex flex-wrap gap-2">
        {legendOrder.map((status) => {
          const visual = machineStatusVisual[status];
          return (
            <li key={status}>
              <Badge tone={visual.tone} icon={visual.icon}>
                {visual.label} ({machines.byStatus[status]})
              </Badge>
            </li>
          );
        })}
        {machines.unobserved > 0 ? (
          <li>
            <Badge tone="neutral" icon="info">
              No data ({machines.unobserved})
            </Badge>
          </li>
        ) : null}
      </ul>
      <p className="text-caption text-on-surface-secondary">
        Each machine shows its status as an icon and label. Idle machines have a dashed border; machines without a snapshot, a dotted one. Select a machine to inspect it.
      </p>
      <div className="grid min-w-0 gap-4 xl:grid-cols-2">
        {plants.map((plant) => (
          <PlantPanel
            key={plant.id}
            plant={plant}
            lines={dataset.lines.filter((l) => l.plantId === plant.id)}
            states={states.filter((s) => s.machine.plantId === plant.id)}
            selectedId={selectedId}
            onSelect={onSelect}
          />
        ))}
      </div>
    </div>
  );
}
