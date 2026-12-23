// Runtime validation of the seed JSON (no schema library: the shape is small and fixed).
// Checks field types, enum values, timestamp format, unique IDs, foreign keys and
// quantity consistency. Returns every problem found, not just the first.
import {
  ALERT_REFERENCE_TYPES,
  OPERATION_STATUSES,
  type ActivityEntry,
  type Alert,
  type Dataset,
  type Line,
  type Machine,
  type MachineSnapshot,
  type Metadata,
  type Operation,
  type Plant,
  type QualityChecks,
  type Shift,
  type WorkOrder,
} from "@/types/domain";
import { MACHINE_STATUSES, ORDER_STATUSES, PRIORITIES, SEVERITIES } from "@/types/status";

export type ValidationResult = { ok: true; dataset: Dataset } | { ok: false; issues: string[] };

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;
const ISO_TIMESTAMP = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[+-]\d{2}:\d{2})$/;
const CLOCK = /^\d{2}:\d{2}$/;

type Obj = Record<string, unknown>;

/** Collects issues while reading typed fields from unknown input. */
class Reader {
  readonly issues: string[] = [];

  fail(path: string, message: string): void {
    this.issues.push(`${path}: ${message}`);
  }

  object(value: unknown, path: string): Obj | null {
    if (typeof value === "object" && value !== null && !Array.isArray(value)) return value as Obj;
    this.fail(path, "expected an object");
    return null;
  }

  array(obj: Obj, key: string, path: string): unknown[] {
    const value = obj[key];
    if (Array.isArray(value)) return value;
    this.fail(`${path}.${key}`, "expected an array");
    return [];
  }

  string(obj: Obj, key: string, path: string, pattern?: RegExp): string {
    const value = obj[key];
    if (typeof value !== "string" || value.trim() === "") {
      this.fail(`${path}.${key}`, "expected a non-empty string");
      return "";
    }
    if (pattern && !pattern.test(value)) this.fail(`${path}.${key}`, `unexpected format "${value}"`);
    if (pattern === ISO_TIMESTAMP && Number.isNaN(Date.parse(value))) this.fail(`${path}.${key}`, `invalid timestamp "${value}"`);
    return value;
  }

  nullableString(obj: Obj, key: string, path: string, pattern?: RegExp): string | null {
    if (obj[key] === null) return null;
    return this.string(obj, key, path, pattern);
  }

  optionalString(obj: Obj, key: string, path: string): string | undefined {
    if (obj[key] === undefined) return undefined;
    return this.string(obj, key, path);
  }

  count(obj: Obj, key: string, path: string): number {
    const value = obj[key];
    if (typeof value === "number" && Number.isInteger(value) && value >= 0) return value;
    this.fail(`${path}.${key}`, "expected a non-negative integer");
    return 0;
  }

  boolean(obj: Obj, key: string, path: string): boolean {
    const value = obj[key];
    if (typeof value === "boolean") return value;
    this.fail(`${path}.${key}`, "expected a boolean");
    return false;
  }

  oneOf<T extends string>(obj: Obj, key: string, path: string, allowed: readonly T[]): T {
    const value = obj[key];
    if (typeof value === "string" && (allowed as readonly string[]).includes(value)) return value as T;
    this.fail(`${path}.${key}`, `expected one of ${allowed.join(", ")}`);
    return allowed[0]!;
  }

  list<T>(obj: Obj, key: string, path: string, read: (item: Obj, itemPath: string) => T): T[] {
    return this.array(obj, key, path).flatMap((item, index) => {
      const itemPath = `${path}.${key}[${index}]`;
      const o = this.object(item, itemPath);
      return o ? [read(o, itemPath)] : [];
    });
  }
}

function uniqueIds(r: Reader, items: ReadonlyArray<{ id: string }>, label: string): Set<string> {
  const ids = new Set<string>();
  for (const item of items) {
    if (ids.has(item.id)) r.fail(label, `duplicate id "${item.id}"`);
    ids.add(item.id);
  }
  return ids;
}

function ref(r: Reader, ids: Set<string>, value: string | null, path: string, label: string): void {
  if (value !== null && !ids.has(value)) r.fail(path, `unknown ${label} "${value}"`);
}

export function validateDataset(raw: unknown): ValidationResult {
  const r = new Reader();
  const root = r.object(raw, "root");
  if (!root) return { ok: false, issues: r.issues };

  const m = r.object(root.metadata, "metadata") ?? {};
  const metadata: Metadata = {
    version: r.string(m, "version", "metadata"),
    fictional: r.boolean(m, "fictional", "metadata"),
    timezone: r.string(m, "timezone", "metadata"),
    defaultDate: r.string(m, "defaultDate", "metadata", ISO_DATE),
    defaultPlant: r.string(m, "defaultPlant", "metadata"),
    defaultShift: r.string(m, "defaultShift", "metadata"),
    defaultReferenceAt: r.string(m, "defaultReferenceAt", "metadata", ISO_TIMESTAMP),
    notes: Array.isArray(m.notes) ? m.notes.filter((n): n is string => typeof n === "string") : [],
  };
  if (!metadata.fictional) r.fail("metadata.fictional", "the demo must use fictional data");

  const plants = r.list<Plant>(root, "plants", "root", (o, p) => ({ id: r.string(o, "id", p), name: r.string(o, "name", p) }));
  const lines = r.list<Line>(root, "lines", "root", (o, p) => ({
    id: r.string(o, "id", p),
    plantId: r.string(o, "plantId", p),
    name: r.string(o, "name", p),
  }));
  const shifts = r.list<Shift>(root, "shifts", "root", (o, p) => ({
    id: r.string(o, "id", p),
    name: r.string(o, "name", p),
    start: r.string(o, "start", p, CLOCK),
    end: r.string(o, "end", p, CLOCK),
  }));
  const machines = r.list<Machine>(root, "machines", "root", (o, p) => ({
    id: r.string(o, "id", p),
    name: r.string(o, "name", p),
    plantId: r.string(o, "plantId", p),
    lineId: r.string(o, "lineId", p),
  }));
  const machineSnapshots = r.list<MachineSnapshot>(root, "machineSnapshots", "root", (o, p) => ({
    machineId: r.string(o, "machineId", p),
    date: r.string(o, "date", p, ISO_DATE),
    shiftId: r.string(o, "shiftId", p),
    status: r.oneOf(o, "status", p, MACHINE_STATUSES),
    observedAt: r.string(o, "observedAt", p, ISO_TIMESTAMP),
    relatedWorkOrderId: r.nullableString(o, "relatedWorkOrderId", p),
    conditionNotes: r.string(o, "conditionNotes", p),
  }));
  const workOrders = r.list<WorkOrder>(root, "workOrders", "root", (o, p) => {
    const q = r.object(o.qualityChecks, `${p}.qualityChecks`) ?? {};
    const qualityChecks: QualityChecks = {
      inspectedUnits: r.count(q, "inspectedUnits", `${p}.qualityChecks`),
      passedUnits: r.count(q, "passedUnits", `${p}.qualityChecks`),
      rejectedUnits: r.count(q, "rejectedUnits", `${p}.qualityChecks`),
      result: r.string(q, "result", `${p}.qualityChecks`),
    };
    return {
      id: r.string(o, "id", p),
      productionDate: r.string(o, "productionDate", p, ISO_DATE),
      plantId: r.string(o, "plantId", p),
      shiftId: r.string(o, "shiftId", p),
      lineId: r.string(o, "lineId", p),
      product: r.string(o, "product", p),
      targetUnits: r.count(o, "targetUnits", p),
      completedUnits: r.count(o, "completedUnits", p),
      rejectedUnits: r.count(o, "rejectedUnits", p),
      priority: r.oneOf(o, "priority", p, PRIORITIES),
      status: r.oneOf(o, "status", p, ORDER_STATUSES),
      dueAt: r.string(o, "dueAt", p, ISO_TIMESTAMP),
      operator: r.string(o, "operator", p),
      delayReason: r.nullableString(o, "delayReason", p),
      operations: r.list<Operation>(o, "operations", p, (op, opPath) => ({
        sequence: r.count(op, "sequence", opPath),
        name: r.string(op, "name", opPath),
        status: r.oneOf(op, "status", opPath, OPERATION_STATUSES),
      })),
      qualityChecks,
      activityHistory: r.list<ActivityEntry>(o, "activityHistory", p, (a, aPath) => {
        const entry: ActivityEntry = {
          timestamp: r.string(a, "timestamp", aPath, ISO_TIMESTAMP),
          action: r.string(a, "action", aPath),
          actor: r.string(a, "actor", aPath),
        };
        const reason = r.optionalString(a, "reason", aPath);
        if (reason !== undefined) entry.reason = reason;
        return entry;
      }),
    };
  });
  const alerts = r.list<Alert>(root, "alerts", "root", (o, p) => ({
    id: r.string(o, "id", p),
    date: r.string(o, "date", p, ISO_DATE),
    shiftId: r.string(o, "shiftId", p),
    plantId: r.string(o, "plantId", p),
    severity: r.oneOf(o, "severity", p, SEVERITIES),
    message: r.string(o, "message", p),
    referenceType: r.oneOf(o, "referenceType", p, ALERT_REFERENCE_TYPES),
    referenceId: r.string(o, "referenceId", p),
    relatedWorkOrderId: r.nullableString(o, "relatedWorkOrderId", p),
    timestamp: r.string(o, "timestamp", p, ISO_TIMESTAMP),
    acknowledged: r.boolean(o, "acknowledged", p),
    acknowledgedAt: r.nullableString(o, "acknowledgedAt", p, ISO_TIMESTAMP),
  }));

  // Identity and relationships.
  const plantIds = uniqueIds(r, plants, "plants");
  const lineIds = uniqueIds(r, lines, "lines");
  const shiftIds = uniqueIds(r, shifts, "shifts");
  const machineIds = uniqueIds(r, machines, "machines");
  const orderIds = uniqueIds(r, workOrders, "workOrders");
  uniqueIds(r, alerts, "alerts");
  const lineById = new Map(lines.map((l) => [l.id, l]));

  lines.forEach((l) => ref(r, plantIds, l.plantId, `lines.${l.id}.plantId`, "plant"));
  machines.forEach((mc) => {
    ref(r, plantIds, mc.plantId, `machines.${mc.id}.plantId`, "plant");
    ref(r, lineIds, mc.lineId, `machines.${mc.id}.lineId`, "line");
    if (lineById.get(mc.lineId) && lineById.get(mc.lineId)?.plantId !== mc.plantId) r.fail(`machines.${mc.id}`, "line belongs to another plant");
  });
  const snapshotKeys = new Set<string>();
  machineSnapshots.forEach((s, i) => {
    const path = `machineSnapshots[${i}]`;
    ref(r, machineIds, s.machineId, `${path}.machineId`, "machine");
    ref(r, shiftIds, s.shiftId, `${path}.shiftId`, "shift");
    ref(r, orderIds, s.relatedWorkOrderId, `${path}.relatedWorkOrderId`, "work order");
    const key = `${s.machineId}|${s.date}|${s.shiftId}`;
    if (snapshotKeys.has(key)) r.fail(path, `duplicate snapshot for ${key}`);
    snapshotKeys.add(key);
  });
  workOrders.forEach((w) => {
    const path = `workOrders.${w.id}`;
    ref(r, plantIds, w.plantId, `${path}.plantId`, "plant");
    ref(r, shiftIds, w.shiftId, `${path}.shiftId`, "shift");
    ref(r, lineIds, w.lineId, `${path}.lineId`, "line");
    if (lineById.get(w.lineId) && lineById.get(w.lineId)?.plantId !== w.plantId) r.fail(path, "line belongs to another plant");
    if (w.rejectedUnits > w.completedUnits) r.fail(path, "rejectedUnits exceeds completedUnits");
    if (w.status === "Delayed" && !w.delayReason) r.fail(path, "Delayed order without a delay reason");
    if (w.status === "Complete" && w.completedUnits < w.targetUnits) r.fail(path, "Complete order below target");
    const q = w.qualityChecks;
    if (q.passedUnits + q.rejectedUnits !== q.inspectedUnits) r.fail(`${path}.qualityChecks`, "passed + rejected ≠ inspected");
  });
  alerts.forEach((a) => {
    const path = `alerts.${a.id}`;
    ref(r, plantIds, a.plantId, `${path}.plantId`, "plant");
    ref(r, shiftIds, a.shiftId, `${path}.shiftId`, "shift");
    ref(r, a.referenceType === "machine" ? machineIds : orderIds, a.referenceId, `${path}.referenceId`, a.referenceType);
    ref(r, orderIds, a.relatedWorkOrderId, `${path}.relatedWorkOrderId`, "work order");
    if (a.acknowledged !== (a.acknowledgedAt !== null)) r.fail(path, "acknowledged and acknowledgedAt disagree");
  });

  if (r.issues.length > 0) return { ok: false, issues: r.issues };
  return { ok: true, dataset: { metadata, plants, lines, shifts, machines, machineSnapshots, workOrders, alerts } };
}
