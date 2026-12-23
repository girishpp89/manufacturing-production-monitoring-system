"use client";

import Link from "next/link";
import { EmptyState } from "@/components/feedback/states";
import { StatusBadge } from "@/components/ui/Badge";
import { ButtonLink } from "@/components/ui/Button";
import { Card, SectionHeader } from "@/components/ui/Card";
import { Icon } from "@/components/ui/Icon";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/Table";
import { cx } from "@/lib/cx";
import { hrefWithGlobalFilters, type GlobalFilters } from "@/lib/filters";
import { routes } from "@/lib/routes";
import type { WorkOrder } from "@/types/domain";
import { formatDateTime, formatPercent, formatTime } from "@/utils/format";
import { isOverdue, orderProgressPct } from "@/utils/kpi";

export const RECENT_ORDER_LIMIT = 4;

interface RecentWorkOrdersProps {
  /** In-scope orders already sorted by urgency (utils/sorting compareByUrgency). */
  orders: WorkOrder[];
  totalInScope: number;
  referenceEpoch: number;
  filters: GlobalFilters;
}

function progressText(order: WorkOrder): string {
  return `${order.completedUnits}/${order.targetUnits} (${formatPercent(orderProgressPct(order), 0)})`;
}

function Badges({ order, overdue }: { order: WorkOrder; overdue: boolean }) {
  return (
    <span className="flex flex-wrap gap-1">
      <StatusBadge kind="order" value={order.status} />
      {overdue ? <StatusBadge kind="overdue" /> : null}
    </span>
  );
}

/** Due time only when the order is due on the selected date; otherwise date and time. */
function dueText(order: WorkOrder, filters: GlobalFilters): string {
  return order.dueAt.startsWith(filters.date) ? formatTime(order.dueAt) : formatDateTime(order.dueAt);
}

function priorityClass(order: WorkOrder): string {
  return order.priority === "Urgent" ? "text-critical font-medium" : order.priority === "High" ? "text-warning font-medium" : "";
}

export function RecentWorkOrders({ orders, totalInScope, referenceEpoch, filters }: RecentWorkOrdersProps) {
  const rows = orders.slice(0, RECENT_ORDER_LIMIT);
  const viewAll = hrefWithGlobalFilters(routes.workOrders, filters);
  const detail = (order: WorkOrder) => hrefWithGlobalFilters(routes.workOrder(order.id), filters);

  return (
    <Card as="section" aria-labelledby="recent-orders-title" className="flex flex-col gap-4">
      <SectionHeader
        id="recent-orders-title"
        title="Recent Work Orders"
        description="Ordered by urgency: overdue and delayed orders first"
        action={
          <Link href={viewAll} className="inline-flex min-h-11 items-center gap-1 text-label text-primary hover:underline">
            View All Orders{" "}
            <span className="sr-only">({totalInScope} in this context)</span>
            <Icon name="arrowForward" size={18} />
          </Link>
        }
      />

      {rows.length === 0 ? (
        <EmptyState
          title="No work orders in this context"
          description="Nothing is scheduled for the selected plant, shift and date."
        />
      ) : (
        <>
          {/* ≥768px: table. Priority, line and due time sit under the product name so no column is cut off. */}
          <div className="hidden md:block">
            <Table caption={`Top ${rows.length} work orders by urgency`}>
              <THead>
                <tr>
                  <TH className="whitespace-nowrap">Order ID</TH>
                  <TH>Product</TH>
                  <TH>Progress</TH>
                  <TH>Status</TH>
                  <TH className="text-right">Action</TH>
                </tr>
              </THead>
              <TBody>
                {rows.map((order) => {
                  const overdue = isOverdue(order, referenceEpoch);
                  return (
                    <TR key={order.id} tone={order.status === "Delayed" ? "critical" : overdue ? "warning" : undefined}>
                      <TD className="font-mono text-mono whitespace-nowrap">{order.id}</TD>
                      <TD>
                        <span className="block text-label text-on-surface">{order.product}</span>
                        <span className="block text-caption text-on-surface-secondary">
                          <span className={priorityClass(order)}>{order.priority}</span> · {order.lineId} · Due {dueText(order, filters)}
                        </span>
                      </TD>
                      <TD className="font-mono text-mono whitespace-nowrap">{progressText(order)}</TD>
                      <TD>
                        <Badges order={order} overdue={overdue} />
                      </TD>
                      <TD className="text-right">
                        <ButtonLink
                          href={detail(order)}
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
          </div>

          {/* <768px: cards keep every field and the action. */}
          <ul className="flex flex-col gap-3 md:hidden" aria-label={`Top ${rows.length} work orders by urgency`}>
            {rows.map((order) => {
              const overdue = isOverdue(order, referenceEpoch);
              const tone = order.status === "Delayed" ? "critical" : overdue ? "warning" : null;
              return (
                <li
                  key={order.id}
                  className={cx(
                    "flex flex-col gap-3 rounded-card border p-4",
                    tone === "critical" ? "border-critical-border bg-critical-bg/60" : tone === "warning" ? "border-warning-border bg-warning-bg/70" : "border-border",
                  )}
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-mono text-mono text-on-surface-secondary">
                        {order.id} · {order.lineId}
                      </p>
                      <h3 className="text-card text-on-surface">{order.product}</h3>
                    </div>
                    <Badges order={order} overdue={overdue} />
                  </div>
                  <div className="flex items-center gap-3">
                    <ProgressBar
                      value={order.completedUnits}
                      max={order.targetUnits}
                      label={`${order.id} progress`}
                      valueText={`${order.completedUnits} of ${order.targetUnits} units`}
                      tone={order.status === "Delayed" ? "critical" : overdue ? "warning" : "primary"}
                    />
                    <span className="shrink-0 font-mono text-mono text-on-surface">{progressText(order)}</span>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-caption text-on-surface-secondary">
                      <span className={priorityClass(order)}>{order.priority}</span> · Due {dueText(order, filters)}
                    </p>
                    <ButtonLink href={detail(order)} size="sm" variant={order.status === "Delayed" ? "primary" : "secondary"}>
                      View Details <span className="sr-only">for {order.id}</span>
                    </ButtonLink>
                  </div>
                </li>
              );
            })}
          </ul>
        </>
      )}
    </Card>
  );
}
