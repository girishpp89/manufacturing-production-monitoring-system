import type { ReactNode } from "react";
import { cx } from "@/lib/cx";
import {
  acknowledgementVisual,
  machineStatusVisual,
  operationStatusVisual,
  orderStatusVisual,
  overdueVisual,
  priorityVisual,
  severityVisual,
  toneClasses,
  type StatusVisual,
  type Tone,
} from "@/lib/status";
import type { OperationStatus } from "@/types/domain";
import type { AcknowledgementState, MachineStatus, OrderStatus, Priority, Severity } from "@/types/status";
import { Icon, type IconName } from "./Icon";

interface BadgeProps {
  tone: Tone;
  icon?: IconName;
  /** "solid" is the stronger fill used on SVG/floor nodes (e.g. FAULT). */
  emphasis?: "soft" | "solid";
  className?: string;
  children: ReactNode;
}

const solidClasses: Record<Tone, string> = {
  running: "bg-running text-white border-running",
  idle: "bg-idle text-white border-idle",
  warning: "bg-warning text-white border-warning",
  critical: "bg-critical text-white border-critical",
  complete: "bg-primary text-on-primary border-primary",
  neutral: "bg-on-surface-secondary text-white border-on-surface-secondary",
};

/** Text label + optional icon in a 6px-radius pill. Colour is never the only signal. */
export function Badge({ tone, icon, emphasis = "soft", className, children }: BadgeProps) {
  const soft = toneClasses[tone];
  return (
    <span
      className={cx(
        "inline-flex max-w-full items-center gap-1 rounded-badge border px-2 py-0.5 text-caption font-medium whitespace-nowrap",
        emphasis === "solid" ? solidClasses[tone] : cx(soft.text, soft.bg, soft.border),
        className,
      )}
    >
      {icon ? <Icon name={icon} size={14} /> : null}
      <span className="truncate">{children}</span>
    </span>
  );
}

type StatusBadgeProps =
  | { kind: "machine"; value: MachineStatus }
  | { kind: "order"; value: OrderStatus }
  | { kind: "operation"; value: OperationStatus }
  | { kind: "overdue" }
  | { kind: "priority"; value: Priority }
  | { kind: "severity"; value: Severity }
  | { kind: "acknowledgement"; value: AcknowledgementState; severity: Severity };

function visualFor(props: StatusBadgeProps): StatusVisual {
  switch (props.kind) {
    case "machine":
      return machineStatusVisual[props.value];
    case "order":
      return orderStatusVisual[props.value];
    case "operation":
      return operationStatusVisual[props.value];
    case "overdue":
      return overdueVisual;
    case "priority":
      return priorityVisual[props.value];
    case "severity":
      return severityVisual[props.value];
    case "acknowledgement":
      return acknowledgementVisual(props.value, props.severity);
  }
}

/** Domain-aware badge: label, tone and icon come from the central mapping in lib/status. */
export function StatusBadge(props: StatusBadgeProps & { emphasis?: "soft" | "solid"; className?: string }) {
  const visual = visualFor(props);
  return (
    <Badge tone={visual.tone} icon={visual.icon} emphasis={props.emphasis} className={props.className}>
      {visual.label}
    </Badge>
  );
}
