// Entity types for data/Production_Monitoring_Mock_Data.json, named exactly as in the file.
// The seed is validated against these at load time (src/lib/seed.ts).
import type { MachineStatus, OrderStatus, Priority, Severity } from "./status";

/** ISO 8601 timestamp with offset, e.g. "2026-12-22T18:00:00+05:30". */
export type IsoTimestamp = string;
/** Calendar date "YYYY-MM-DD" (production date, not an instant). */
export type IsoDate = string;

export interface Metadata {
  version: string;
  fictional: boolean;
  timezone: string;
  defaultDate: IsoDate;
  defaultPlant: string;
  defaultShift: string;
  defaultReferenceAt: IsoTimestamp;
  notes: string[];
}

export interface Plant {
  id: string;
  name: string;
}

export interface Line {
  id: string;
  plantId: string;
  name: string;
}

export interface Shift {
  id: string;
  name: string;
  /** "HH:MM" local plant time. */
  start: string;
  end: string;
}

export interface Machine {
  id: string;
  name: string;
  plantId: string;
  lineId: string;
}

export interface MachineSnapshot {
  machineId: string;
  date: IsoDate;
  shiftId: string;
  status: MachineStatus;
  observedAt: IsoTimestamp;
  relatedWorkOrderId: string | null;
  conditionNotes: string;
}

export const OPERATION_STATUSES = ["Pending", "Running", "Paused", "Complete"] as const;
export type OperationStatus = (typeof OPERATION_STATUSES)[number];

export interface Operation {
  sequence: number;
  name: string;
  status: OperationStatus;
}

export interface QualityChecks {
  inspectedUnits: number;
  passedUnits: number;
  rejectedUnits: number;
  result: string;
}

export interface ActivityEntry {
  timestamp: IsoTimestamp;
  action: string;
  actor: string;
  /** Delay reason recorded with the entry (seed entries and Delayed updates). */
  reason?: string;
  /** Added by simulated updates: the status before and after. */
  fromStatus?: OrderStatus;
  toStatus?: OrderStatus;
  /** Added by simulated updates when a delay reason is replaced or cleared. */
  previousReason?: string;
}

export interface WorkOrder {
  id: string;
  productionDate: IsoDate;
  plantId: string;
  shiftId: string;
  lineId: string;
  product: string;
  targetUnits: number;
  /** Units produced, including rejected units. */
  completedUnits: number;
  rejectedUnits: number;
  priority: Priority;
  status: OrderStatus;
  dueAt: IsoTimestamp;
  operator: string;
  delayReason: string | null;
  operations: Operation[];
  qualityChecks: QualityChecks;
  activityHistory: ActivityEntry[];
}

export const ALERT_REFERENCE_TYPES = ["machine", "workOrder"] as const;
export type AlertReferenceType = (typeof ALERT_REFERENCE_TYPES)[number];

export interface Alert {
  id: string;
  date: IsoDate;
  shiftId: string;
  plantId: string;
  severity: Severity;
  message: string;
  referenceType: AlertReferenceType;
  referenceId: string;
  relatedWorkOrderId: string | null;
  timestamp: IsoTimestamp;
  acknowledged: boolean;
  acknowledgedAt: IsoTimestamp | null;
  /** Added by simulated acknowledgement (absent in the seed). */
  acknowledgedBy?: string;
}

/** Shape of each expectedKpis entry. A test oracle only — never read at runtime. */
export interface ExpectedKpi {
  date?: IsoDate;
  planned: number;
  completed: number;
  rejected: number;
  good: number;
  shortfall: number;
  achievementPct: number;
  rejectionPct: number;
  activeOrders: number;
  overdueOrders: number;
  totalMachines: number;
  availableMachines: number;
  availabilityPct: number;
  unacknowledgedAlerts: number;
}

/** The operational dataset the app works on (seed or seed + local overrides). */
export interface Dataset {
  metadata: Metadata;
  plants: Plant[];
  lines: Line[];
  shifts: Shift[];
  machines: Machine[];
  machineSnapshots: MachineSnapshot[];
  workOrders: WorkOrder[];
  alerts: Alert[];
}
