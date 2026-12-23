// Geometry for the production-floor schematic (pure, unit-tested). Each plant panel is laid
// out for its measured pixel width, so text stays at its design size instead of scaling
// with the viewBox: two machine columns from 440px, one column below (stacked nodes on
// phones, no tiny labels).
import type { Line, Plant } from "@/types/domain";
import { MACHINE_STATUSES } from "@/types/status";
import type { MachineState } from "./kpi";

export const FLOOR = {
  padX: 16,
  padTop: 8,
  padBottom: 16,
  lineLabel: 30,
  nodeHeight: 100,
  columnGap: 28,
  rowGap: 12,
  lineGap: 8,
  twoColumnMinWidth: 440,
  minWidth: 240,
} as const;

export interface FloorNode {
  state: MachineState;
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface FloorLine {
  line: Line;
  /** Baseline of the "LINE A-L1" label and the y of its rule. */
  labelY: number;
  nodes: FloorNode[];
  /** Dashed links between neighbouring machines on the same row of a line. */
  connectors: Array<{ x1: number; x2: number; y: number }>;
}

export interface PlantFloor {
  width: number;
  height: number;
  columns: 1 | 2;
  lines: FloorLine[];
}

export function layoutPlantFloor(lines: readonly Line[], states: readonly MachineState[], measuredWidth: number): PlantFloor {
  const width = Math.max(FLOOR.minWidth, Math.floor(measuredWidth));
  const columns: 1 | 2 = width >= FLOOR.twoColumnMinWidth ? 2 : 1;
  const nodeWidth = (width - FLOOR.padX * 2 - FLOOR.columnGap * (columns - 1)) / columns;

  let y = FLOOR.padTop;
  const laidOut: FloorLine[] = [...lines]
    .sort((a, b) => a.id.localeCompare(b.id))
    .map((line) => {
      const machines = states.filter((s) => s.machine.lineId === line.id).sort((a, b) => a.machine.id.localeCompare(b.machine.id, "en", { numeric: true }));
      const labelY = y + 18;
      y += FLOOR.lineLabel;
      const nodes: FloorNode[] = machines.map((state, index) => {
        const column = index % columns;
        const row = Math.floor(index / columns);
        return {
          state,
          x: FLOOR.padX + column * (nodeWidth + FLOOR.columnGap),
          y: y + row * (FLOOR.nodeHeight + FLOOR.rowGap),
          width: nodeWidth,
          height: FLOOR.nodeHeight,
        };
      });
      const rows = Math.max(1, Math.ceil(machines.length / columns));
      y += rows * FLOOR.nodeHeight + (rows - 1) * FLOOR.rowGap + FLOOR.lineGap;

      const connectors = nodes.flatMap((node, index) => {
        const next = nodes[index + 1];
        return next && next.y === node.y ? [{ x1: node.x + node.width, x2: next.x, y: node.y + node.height / 2 }] : [];
      });
      return { line, labelY, nodes, connectors };
    });

  return { width, height: y - FLOOR.lineGap + FLOOR.padBottom, columns, lines: laidOut };
}

/** Exception-first plant order (most faults, then maintenance, then id): Plant B first on 22 Dec. */
export function sortPlantsByExceptions(plants: readonly Plant[], states: readonly MachineState[]): Plant[] {
  const score = (plant: Plant) => {
    const statuses = states.filter((s) => s.machine.plantId === plant.id).map((s) => s.snapshot?.status);
    return MACHINE_STATUSES.slice(0, 2).map((status) => statuses.filter((s) => s === status).length);
  };
  return [...plants].sort((a, b) => {
    const [fa = 0, ma = 0] = score(a);
    const [fb = 0, mb = 0] = score(b);
    return fb - fa || mb - ma || a.id.localeCompare(b.id);
  });
}

/** Shortens text to fit an approximate pixel width (avg glyph width), with an ellipsis. */
export function fitText(text: string, maxWidth: number, glyphWidth: number): string {
  const max = Math.max(4, Math.floor(maxWidth / glyphWidth));
  return text.length <= max ? text : `${text.slice(0, max - 1).trimEnd()}…`;
}
