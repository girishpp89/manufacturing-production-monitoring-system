// Central mapping from domain status values to visual semantics (label + tone + icon).
// Every badge, SVG node and legend must use these so meaning never relies on colour alone
// and never differs between screens.
import type { IconName } from "@/components/ui/icon-paths";
import type { OperationStatus } from "@/types/domain";
import type {
  AcknowledgementState,
  MachineStatus,
  OrderStatus,
  Priority,
  Severity,
} from "@/types/status";

export type Tone = "running" | "idle" | "warning" | "critical" | "complete" | "neutral";

export interface StatusVisual {
  label: string;
  tone: Tone;
  /** Omitted only where the text label alone is the approved design (priority Normal/High). */
  icon?: IconName;
}

export const machineStatusVisual: Record<MachineStatus, StatusVisual> = {
  Running: { label: "Running", tone: "running", icon: "playCircle" },
  Idle: { label: "Idle", tone: "idle", icon: "pauseCircle" },
  Maintenance: { label: "Maintenance", tone: "warning", icon: "build" },
  Fault: { label: "Fault", tone: "critical", icon: "error" },
};

export const orderStatusVisual: Record<OrderStatus, StatusVisual> = {
  Queued: { label: "Queued", tone: "idle", icon: "pending" },
  Running: { label: "Running", tone: "running", icon: "playCircle" },
  Delayed: { label: "Delayed", tone: "critical", icon: "error" },
  Complete: { label: "Complete", tone: "complete", icon: "checkCircle" },
};

/** Operation steps on the work-order detail (recorded data, never derived telemetry). */
export const operationStatusVisual: Record<OperationStatus, StatusVisual> = {
  Complete: { label: "Complete", tone: "running", icon: "checkCircle" },
  Running: { label: "Running", tone: "running", icon: "playCircle" },
  Paused: { label: "Paused", tone: "critical", icon: "pauseCircle" },
  Pending: { label: "Pending", tone: "idle", icon: "schedule" },
};

/** Overdue is a derived flag shown alongside the order status, never instead of it. */
export const overdueVisual: StatusVisual = { label: "Overdue", tone: "warning", icon: "schedule" };

export const priorityVisual: Record<Priority, StatusVisual> = {
  Urgent: { label: "Urgent", tone: "critical", icon: "priorityHigh" },
  High: { label: "High", tone: "warning" },
  Normal: { label: "Normal", tone: "neutral" },
};

export const severityVisual: Record<Severity, StatusVisual> = {
  Critical: { label: "Critical", tone: "critical", icon: "error" },
  High: { label: "High", tone: "warning", icon: "warning" },
  Info: { label: "Info", tone: "idle", icon: "info" },
};

/** Unacknowledged alerts take the alert's severity tone; acknowledged is neutral-positive. */
export function acknowledgementVisual(state: AcknowledgementState, severity: Severity): StatusVisual {
  if (state === "Acknowledged") return { label: "Acknowledged", tone: "running", icon: "checkCircle" };
  return { label: "Unacknowledged", tone: severityVisual[severity].tone, icon: "notificationsActive" };
}

/** Tailwind classes per tone: text, background and border for badges and tinted cards. */
export const toneClasses: Record<Tone, { text: string; bg: string; border: string }> = {
  running: { text: "text-running", bg: "bg-running-bg", border: "border-running-border" },
  idle: { text: "text-idle", bg: "bg-idle-bg", border: "border-idle-border" },
  warning: { text: "text-warning", bg: "bg-warning-bg", border: "border-warning-border" },
  critical: { text: "text-critical", bg: "bg-critical-bg", border: "border-critical-border" },
  complete: { text: "text-on-primary-container", bg: "bg-primary-container", border: "border-primary-container" },
  neutral: { text: "text-on-surface-secondary", bg: "bg-surface", border: "border-border-strong" },
};
