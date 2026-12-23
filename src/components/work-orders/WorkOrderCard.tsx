import { ButtonLink } from "@/components/ui/Button";
import { cx } from "@/lib/cx";
import type { WorkOrder } from "@/types/domain";
import { dueText, OrderBadges, OrderProgress, orderTone, PriorityText, progressText } from "./order-display";

interface WorkOrderCardProps {
  order: WorkOrder;
  overdue: boolean;
  selectedDate: string;
  detailHref: string;
}

/** Card form of a list row (<1280px): every table field plus the action, nothing hidden. */
export function WorkOrderCard({ order, overdue, selectedDate, detailHref }: WorkOrderCardProps) {
  const tone = orderTone(order, overdue);
  return (
    <li
      data-order-id={order.id}
      className={cx(
        "flex min-w-0 flex-col gap-3 rounded-card border p-4 shadow-card",
        tone === "critical" ? "border-critical-border bg-critical-bg/60" : tone === "warning" ? "border-warning-border bg-warning-bg/70" : "border-border bg-surface",
      )}
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="font-mono text-mono text-on-surface-secondary">
            {order.id} · {order.lineId}
          </p>
          <h3 className="text-card text-on-surface">{order.product}</h3>
        </div>
        <OrderBadges order={order} overdue={overdue} />
      </div>
      <div className="flex items-center gap-3">
        <OrderProgress order={order} overdue={overdue} />
        <span className="shrink-0 font-mono text-mono text-on-surface">{progressText(order)}</span>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-caption text-on-surface-secondary">
          <PriorityText order={order} /> · Due <span className="font-mono text-mono">{dueText(order, selectedDate)}</span>
        </p>
        <ButtonLink href={detailHref} size="sm" variant={order.status === "Delayed" ? "primary" : "secondary"}>
          View Details <span className="sr-only">for {order.id}</span>
        </ButtonLink>
      </div>
    </li>
  );
}
