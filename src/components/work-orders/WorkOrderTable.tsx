import { StatusBadge } from "@/components/ui/Badge";
import { ButtonLink } from "@/components/ui/Button";
import { SortHeader, Table, TBody, TD, TH, THead, TR } from "@/components/ui/Table";
import type { WorkOrder } from "@/types/domain";
import { isOverdue } from "@/utils/kpi";
import type { SortDirection, WorkOrderSortKey } from "@/utils/sorting";
import { dueText, OrderProgress, orderTone, PriorityText } from "./order-display";

export type ColumnSortKey = Exclude<WorkOrderSortKey, "urgency">;

interface WorkOrderTableProps {
  rows: readonly WorkOrder[];
  caption: string;
  referenceEpoch: number;
  selectedDate: string;
  sort: ColumnSortKey | null;
  direction: SortDirection;
  onSort: (key: ColumnSortKey) => void;
  detailHref: (order: WorkOrder) => string;
}

/**
 * Desktop table (≥1280px). Sortable headers are buttons with aria-sort on the <th>. The line
 * sits under the product and the Overdue flag under the due time, so all columns fit at 1280px.
 */
export function WorkOrderTable({ rows, caption, referenceEpoch, selectedDate, sort, direction, onSort, detailHref }: WorkOrderTableProps) {
  const header = (key: ColumnSortKey, label: string, className?: string) => (
    <SortHeader label={label} sortKey={key} activeKey={sort} direction={direction} onSort={onSort} className={className} />
  );
  return (
    <Table caption={caption}>
      <THead>
        <tr>
          {header("id", "Work Order ID", "whitespace-nowrap")}
          {header("product", "Product / Line")}
          {header("progress", "Progress")}
          {header("priority", "Priority")}
          {header("status", "Status")}
          {header("dueAt", "Due")}
          <TH className="text-right">Action</TH>
        </tr>
      </THead>
      <TBody>
        {rows.map((order) => {
          const overdue = isOverdue(order, referenceEpoch);
          return (
            <TR key={order.id} tone={orderTone(order, overdue)} data-order-id={order.id}>
              <TD className="font-mono text-mono whitespace-nowrap">{order.id}</TD>
              <TD>
                <span className="block text-label text-on-surface">{order.product}</span>
                <span className="block font-mono text-mono text-on-surface-secondary">Line {order.lineId}</span>
              </TD>
              <TD>
                <div className="flex min-w-32 items-center gap-2">
                  <OrderProgress order={order} overdue={overdue} className="w-16" />
                  <span className="font-mono text-mono whitespace-nowrap">
                    {order.completedUnits}/{order.targetUnits}
                  </span>
                </div>
              </TD>
              <TD>
                <PriorityText order={order} />
              </TD>
              <TD>
                <StatusBadge kind="order" value={order.status} />
              </TD>
              <TD>
                <div className="flex flex-col items-start gap-1">
                  <span className={overdue ? "font-mono text-mono whitespace-nowrap text-warning" : "font-mono text-mono whitespace-nowrap"}>
                    {dueText(order, selectedDate)}
                  </span>
                  {overdue ? <StatusBadge kind="overdue" /> : null}
                </div>
              </TD>
              <TD className="text-right">
                <ButtonLink
                  href={detailHref(order)}
                  size="sm"
                  variant={order.status === "Delayed" ? "primary" : "secondary"}
                  className="whitespace-nowrap"
                >
                  View Details <span className="sr-only">for {order.id}</span>
                </ButtonLink>
              </TD>
            </TR>
          );
        })}
      </TBody>
    </Table>
  );
}
