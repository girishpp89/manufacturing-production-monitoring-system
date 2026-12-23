"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import { EmptyState, NoResults } from "@/components/feedback/states";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Icon } from "@/components/ui/Icon";
import { SearchInput, Select } from "@/components/ui/inputs";
import { Pagination, pageCount } from "@/components/ui/Pagination";
import { useAppData } from "@/context/AppDataProvider";
import { useGlobalFilters } from "@/hooks/useGlobalFilters";
import { describeFilters, hrefWithGlobalFilters, plantLabel } from "@/lib/filters";
import { rememberListQuery } from "@/lib/list-memory";
import { routes } from "@/lib/routes";
import { ORDER_STATUSES, PRIORITIES } from "@/types/status";
import type { WorkOrder } from "@/types/domain";
import { contextReference, isOverdue, ordersInScope } from "@/utils/kpi";
import { sortWorkOrders, type SortDirection } from "@/utils/sorting";
import {
  DEFAULT_WORK_ORDER_LIST,
  filterWorkOrders,
  hasWorkOrderListFilters,
  parseWorkOrderListFilters,
  summarizeWorkOrders,
  WORK_ORDER_PAGE_SIZE,
  workOrderListParamValues,
  type WorkOrderListFilters,
} from "@/utils/work-orders";
import { WorkOrderCard } from "./WorkOrderCard";
import { WorkOrderSummary } from "./WorkOrderSummary";
import { WorkOrderTable, type ColumnSortKey } from "./WorkOrderTable";

/** Sort choices for the card layout (<1280px), where there are no column headers. */
const SORT_CHOICES: readonly { value: string; label: string; sort: ColumnSortKey | null; direction: SortDirection }[] = [
  { value: "urgency", label: "Urgency (default)", sort: null, direction: "ascending" },
  { value: "dueAt:ascending", label: "Due date, earliest first", sort: "dueAt", direction: "ascending" },
  { value: "dueAt:descending", label: "Due date, latest first", sort: "dueAt", direction: "descending" },
  { value: "priority:ascending", label: "Priority, most urgent first", sort: "priority", direction: "ascending" },
  { value: "progress:ascending", label: "Progress, lowest first", sort: "progress", direction: "ascending" },
  { value: "progress:descending", label: "Progress, highest first", sort: "progress", direction: "descending" },
  { value: "status:ascending", label: "Status", sort: "status", direction: "ascending" },
  { value: "id:ascending", label: "Work order ID", sort: "id", direction: "ascending" },
  { value: "product:ascending", label: "Product, A–Z", sort: "product", direction: "ascending" },
];

function sortChoiceValue(filters: WorkOrderListFilters): string {
  if (filters.sort === null) return "urgency";
  const value = `${filters.sort}:${filters.direction}`;
  return SORT_CHOICES.some((c) => c.value === value) ? value : `${filters.sort}:ascending`;
}

/**
 * Work-order list. The summary follows the global Plant / Shift / Date filters; search,
 * status, priority, line, the exceptions preset, sort and page are local list state kept
 * in the URL (?q=&status=&priority=&line=&view=&sort=&dir=&page=), so reload and Back
 * restore them. Filters apply first, then sorting, then pagination.
 */
export function WorkOrdersView() {
  const { dataset } = useAppData();
  const { filters } = useGlobalFilters();
  const searchParams = useSearchParams();
  const pathname = usePathname();
  const router = useRouter();

  const linesInScope = useMemo(
    () => dataset.lines.filter((line) => filters.plantId === null || line.plantId === filters.plantId),
    [dataset.lines, filters.plantId],
  );
  // Local state drives the list immediately; the URL mirrors it (inputs read straight from the
  // URL would drop keystrokes while router.replace is pending).
  const [draft, setDraft] = useState(() => parseWorkOrderListFilters(searchParams, linesInScope));
  const list = useMemo<WorkOrderListFilters>(
    () => ({ ...draft, lineId: linesInScope.some((line) => line.id === draft.lineId) ? draft.lineId : null }),
    [draft, linesInScope],
  );

  const view = useMemo(() => {
    const reference = contextReference(dataset, filters);
    const inScope = ordersInScope(dataset.workOrders, filters);
    const matching = filterWorkOrders(inScope, list, reference.epoch);
    const sorted = sortWorkOrders(matching, list.sort ?? "urgency", list.direction, reference.epoch);
    const pages = pageCount(sorted.length, WORK_ORDER_PAGE_SIZE);
    const page = Math.min(list.page, pages);
    return {
      referenceEpoch: reference.epoch,
      inScope,
      summary: summarizeWorkOrders(inScope, reference.epoch),
      sorted,
      page,
      rows: sorted.slice((page - 1) * WORK_ORDER_PAGE_SIZE, page * WORK_ORDER_PAGE_SIZE),
    };
  }, [dataset, filters, list]);

  const setList = useCallback(
    (next: WorkOrderListFilters) => {
      setDraft(next);
      const params = new URLSearchParams(searchParams.toString());
      for (const [key, value] of Object.entries(workOrderListParamValues(next))) {
        if (value === null) params.delete(key);
        else params.set(key, value);
      }
      const query = params.toString();
      router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
    },
    [pathname, router, searchParams],
  );

  // Remember the list URL (including one opened from a dashboard link) for "Back to Work Orders".
  const currentQuery = searchParams.toString();
  useEffect(() => rememberListQuery(routes.workOrders, currentQuery), [currentQuery]);

  /** Any change to what is shown starts again at page 1. */
  const refine = (change: Partial<WorkOrderListFilters>) => setList({ ...list, ...change, page: 1 });
  const clearFilters = () => setList({ ...DEFAULT_WORK_ORDER_LIST, sort: list.sort, direction: list.direction });

  const onSort = (key: ColumnSortKey) => {
    // Ascending → descending → back to the default urgency order.
    if (list.sort !== key) refine({ sort: key, direction: "ascending" });
    else if (list.direction === "ascending") refine({ direction: "descending" });
    else refine({ sort: null, direction: "ascending" });
  };

  const detailHref = (order: WorkOrder) => hrefWithGlobalFilters(routes.workOrder(order.id), filters);
  const filtered = hasWorkOrderListFilters(list);
  const sortLabel = SORT_CHOICES.find((c) => c.value === sortChoiceValue(list))?.label ?? "Urgency (default)";
  const caption = `Work orders, ${filtered ? "filtered, " : ""}sorted by ${sortLabel.toLowerCase()}`;

  return (
    <>
      <section aria-labelledby="wo-summary-title" className="flex flex-col gap-2">
        <h2 id="wo-summary-title" className="sr-only">
          Work order summary for {describeFilters(filters)}
        </h2>
        <WorkOrderSummary summary={view.summary} />
        <p className="text-caption text-on-surface-secondary">
          Overdue is a flag, not a status: an overdue order can also be Running, so the first card can overlap Running.
        </p>
      </section>

      <section aria-labelledby="wo-list-title" className="flex flex-col gap-4">
        <h2 id="wo-list-title" className="sr-only">
          Work orders
        </h2>
        {/* One row from 1440px, as in the desktop frame; two rows below. */}
        <Card padding="md" role="search" aria-label="Filter work orders" className="flex flex-col gap-3 min-[90rem]:flex-row min-[90rem]:items-center">
          <div className="flex flex-col gap-3 xl:flex-row xl:items-center min-[90rem]:min-w-0 min-[90rem]:flex-1">
            <SearchInput
              aria-label="Search by work order ID or product"
              placeholder="Search ID or product…"
              value={list.query}
              onChange={(event) => refine({ query: event.target.value })}
              className="xl:min-w-48 xl:flex-1"
            />
            <div className="grid grid-cols-1 gap-3 min-[360px]:grid-cols-2 md:grid-cols-3 xl:flex">
              <Select aria-label="Status" value={list.status ?? ""} onChange={(e) => refine({ status: (e.target.value || null) as WorkOrderListFilters["status"] })} className="xl:w-40">
                <option value="">All Statuses</option>
                {ORDER_STATUSES.map((status) => (
                  <option key={status} value={status}>
                    {status}
                  </option>
                ))}
              </Select>
              <Select aria-label="Priority" value={list.priority ?? ""} onChange={(e) => refine({ priority: (e.target.value || null) as WorkOrderListFilters["priority"] })} className="xl:w-40">
                <option value="">All Priorities</option>
                {PRIORITIES.map((priority) => (
                  <option key={priority} value={priority}>
                    {priority}
                  </option>
                ))}
              </Select>
              <Select aria-label="Line" value={list.lineId ?? ""} onChange={(e) => refine({ lineId: e.target.value || null })} className="min-[360px]:col-span-2 md:col-span-1 xl:w-40">
                <option value="">All Lines</option>
                {linesInScope.map((line) => (
                  <option key={line.id} value={line.id}>
                    {filters.plantId === null ? `${line.id} · ${plantLabel(line.plantId)}` : line.id}
                  </option>
                ))}
              </Select>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 min-[90rem]:flex-nowrap">
            {/* Column headers sort the table; cards get a sort menu instead. */}
            <label className="flex min-w-0 basis-full items-center gap-2 md:basis-auto md:flex-1 xl:hidden">
              <span className="text-label whitespace-nowrap text-on-surface-secondary">Sort</span>
              <Select
                value={sortChoiceValue(list)}
                onChange={(e) => {
                  const choice = SORT_CHOICES.find((c) => c.value === e.target.value);
                  if (choice) refine({ sort: choice.sort, direction: choice.direction });
                }}
                className="min-w-0 flex-1 md:max-w-72 md:flex-none"
              >
                {SORT_CHOICES.map((choice) => (
                  <option key={choice.value} value={choice.value}>
                    {choice.label}
                  </option>
                ))}
              </Select>
            </label>
            {list.exceptionsOnly ? (
              <span className="inline-flex min-h-11 items-center gap-2 rounded-btn border border-critical-border bg-critical-bg pr-1 pl-3 text-label text-critical">
                <Icon name="warning" size={18} />
                Overdue &amp; delayed only
                <button
                  type="button"
                  onClick={() => refine({ exceptionsOnly: false })}
                  className="inline-flex size-10 items-center justify-center rounded-btn hover:bg-surface"
                  aria-label="Show all work orders, not only overdue and delayed"
                >
                  <Icon name="close" size={18} />
                </button>
              </span>
            ) : (
              <Button size="sm" variant="secondary" icon="warning" onClick={() => refine({ exceptionsOnly: true })} disabled={view.summary.exceptions.length === 0}>
                Only overdue &amp; delayed
              </Button>
            )}
            {filtered ? (
              <Button size="sm" variant="ghost" icon="restartAlt" onClick={clearFilters} className="xl:ml-auto">
                Clear Filters
              </Button>
            ) : null}
          </div>
        </Card>

        {view.inScope.length === 0 ? (
          <EmptyState title="No work orders in this context" description={`Nothing is scheduled for ${describeFilters(filters)}.`} />
        ) : view.sorted.length === 0 ? (
          <NoResults itemLabel="work orders" query={list.query.trim() || undefined} onClear={clearFilters} />
        ) : (
          <Card padding="none" className="flex flex-col overflow-hidden">
            <div className="hidden xl:block">
              <WorkOrderTable
                rows={view.rows}
                caption={caption}
                referenceEpoch={view.referenceEpoch}
                selectedDate={filters.date}
                sort={list.sort}
                direction={list.direction}
                onSort={onSort}
                detailHref={detailHref}
              />
            </div>
            <ul aria-label={caption} className="grid gap-3 p-3 md:grid-cols-2 md:p-4 xl:hidden">
              {view.rows.map((order) => (
                <WorkOrderCard
                  key={order.id}
                  order={order}
                  overdue={isOverdue(order, view.referenceEpoch)}
                  selectedDate={filters.date}
                  detailHref={detailHref(order)}
                />
              ))}
            </ul>
            <Pagination
              page={view.page}
              pageSize={WORK_ORDER_PAGE_SIZE}
              totalItems={view.sorted.length}
              itemLabel="work orders"
              onPageChange={(page) => setList({ ...list, page })}
              className="border-t border-border bg-surface-subtle px-4 py-3"
            />
          </Card>
        )}
      </section>
    </>
  );
}
