import { StatusBadge } from "@/components/ui/Badge";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { cx } from "@/lib/cx";
import type { WorkOrder } from "@/types/domain";
import { formatDateTime, formatPercent, formatTime } from "@/utils/format";
import { orderProgressPct } from "@/utils/kpi";

// Small display pieces shared by every work-order listing (dashboard, list, detail), so a
// status, priority, due time or progress value looks and reads the same everywhere.

/** "20/80 (25%)" */
export function progressText(order: WorkOrder): string {
  return `${order.completedUnits}/${order.targetUnits} (${formatPercent(orderProgressPct(order), 0)})`;
}

/** Due time only when the order is due on the selected date; otherwise date and time. */
export function dueText(order: WorkOrder, selectedDate: string): string {
  return order.dueAt.startsWith(selectedDate) ? formatTime(order.dueAt) : formatDateTime(order.dueAt);
}

/** Status badge plus the derived Overdue flag (shown alongside, never instead of, the status). */
export function OrderBadges({ order, overdue, className }: { order: WorkOrder; overdue: boolean; className?: string }) {
  return (
    <span className={cx("flex flex-wrap gap-1", className)}>
      <StatusBadge kind="order" value={order.status} />
      {overdue ? <StatusBadge kind="overdue" /> : null}
    </span>
  );
}

/** Priority as coloured text (Urgent critical, High warning); the word itself carries the meaning. */
export function PriorityText({ order }: { order: WorkOrder }) {
  return (
    <span className={cx(order.priority === "Urgent" ? "font-medium text-critical" : order.priority === "High" ? "font-medium text-warning" : "")}>
      {order.priority}
    </span>
  );
}

/** Row/card tint: Delayed is critical, an overdue order warning. */
export function orderTone(order: WorkOrder, overdue: boolean): "critical" | "warning" | undefined {
  return order.status === "Delayed" ? "critical" : overdue ? "warning" : undefined;
}

export function OrderProgress({ order, overdue, className }: { order: WorkOrder; overdue: boolean; className?: string }) {
  const tone = order.status === "Delayed" ? "critical" : overdue ? "warning" : order.status === "Complete" ? "running" : "primary";
  return (
    <ProgressBar
      value={order.completedUnits}
      max={order.targetUnits}
      label={`${order.id} progress`}
      valueText={`${order.completedUnits} of ${order.targetUnits} units`}
      tone={tone}
      className={className}
    />
  );
}
