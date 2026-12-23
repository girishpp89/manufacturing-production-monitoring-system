import { KpiCard, KpiGrid } from "@/components/ui/KpiCard";
import type { WorkOrder } from "@/types/domain";
import { formatNumber } from "@/utils/format";
import type { WorkOrderSummary as Summary } from "@/utils/work-orders";

/** "WO-101, WO-106", or the first two and "+N more" so long lists don't swamp the card. */
function idList(orders: readonly WorkOrder[]): string {
  if (orders.length === 0) return "None";
  const ids = orders.map((o) => o.id);
  return ids.length <= 3 ? ids.join(", ") : `${ids.slice(0, 2).join(", ")} +${ids.length - 2} more`;
}

/**
 * Status groups for the orders in the global scope. "Overdue / Delayed" is a unique union
 * (an order counts once) and can overlap Running, which the card states; the other three
 * are plain status counts. Delayed orders appear only in the first card.
 */
export function WorkOrderSummary({ summary }: { summary: Summary }) {
  const { exceptions, exceptionStatusCounts, byStatus } = summary;
  const split = (["Delayed", "Running", "Queued"] as const)
    .filter((status) => exceptionStatusCounts[status])
    .map((status) => `${exceptionStatusCounts[status]} ${status}`)
    .join(" · ");

  return (
    <KpiGrid label="Work order summary" className="grid-cols-1 min-[360px]:grid-cols-2 xl:grid-cols-4">
      <KpiCard
        variant="tinted"
        label="Overdue / Delayed"
        shortLabel="Exceptions"
        icon="warning"
        tone={exceptions.length > 0 ? "critical" : "default"}
        value={formatNumber(exceptions.length)}
        context={
          exceptions.length > 0 ? (
            <>
              <span className="block font-mono text-mono text-critical">{idList(exceptions)}</span>
              <span className="block">{split}</span>
            </>
          ) : (
            "None"
          )
        }
      />
      <KpiCard
        variant="tinted"
        label="Running"
        icon="playCircle"
        tone={byStatus.Running.length > 0 ? "running" : "default"}
        value={formatNumber(byStatus.Running.length)}
        context={<span className="font-mono text-mono">{idList(byStatus.Running)}</span>}
      />
      <KpiCard
        variant="tinted"
        label="Queued"
        icon="pending"
        value={formatNumber(byStatus.Queued.length)}
        context={<span className="font-mono text-mono">{idList(byStatus.Queued)}</span>}
      />
      <KpiCard
        variant="tinted"
        label="Complete"
        icon="checkCircle"
        tone={byStatus.Complete.length > 0 ? "complete" : "default"}
        value={formatNumber(byStatus.Complete.length)}
        context={byStatus.Complete.length > 0 ? "Target quantity met" : "None"}
      />
    </KpiGrid>
  );
}
