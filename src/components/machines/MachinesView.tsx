"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useMemo, useState } from "react";
import { EmptyState, NoResults } from "@/components/feedback/states";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { SearchInput, Select } from "@/components/ui/inputs";
import { useAppData } from "@/context/AppDataProvider";
import { useGlobalFilters } from "@/hooks/useGlobalFilters";
import { useQueryParamDrawer } from "@/hooks/useQueryParamDrawer";
import { describeFilters, plantLabel } from "@/lib/filters";
import { QUERY } from "@/lib/routes";
import { MACHINE_STATUSES } from "@/types/status";
import { availability, machineStates } from "@/utils/kpi";
import {
  alertsForMachine,
  EMPTY_MACHINE_LIST_FILTERS,
  filterMachineStates,
  hasMachineListFilters,
  MACHINE_LIST_PARAMS,
  parseMachineListFilters,
  type MachineListFilters,
} from "@/utils/machines";
import { MachineCard } from "./MachineCard";
import { MachineInspectionDrawer } from "./MachineInspectionDrawer";
import { MachineSummary } from "./MachineSummary";

/**
 * Machine overview. The summary follows the global Plant / Shift / Date filters; search,
 * line and status are local list filters kept in the URL (?q=&line=&status=), so Back from a
 * work order or alert returns to the same list. Inspection reuses the dashboard drawer (?machine=).
 */
export function MachinesView() {
  const { dataset } = useAppData();
  const { filters } = useGlobalFilters();
  const searchParams = useSearchParams();
  const pathname = usePathname();
  const router = useRouter();
  const drawer = useQueryParamDrawer(QUERY.machine);

  const linesInScope = useMemo(
    () => dataset.lines.filter((line) => filters.plantId === null || line.plantId === filters.plantId),
    [dataset.lines, filters.plantId],
  );
  // Local state drives the list immediately; the URL is a mirror for Back/reload. (Reading the
  // inputs straight from the URL would drop keystrokes while router.replace is pending.)
  const [draft, setDraft] = useState(() => parseMachineListFilters(searchParams, linesInScope));
  // A line from another plant (after a plant filter change) counts as "all lines".
  const listFilters = useMemo<MachineListFilters>(
    () => ({ ...draft, lineId: linesInScope.some((line) => line.id === draft.lineId) ? draft.lineId : null }),
    [draft, linesInScope],
  );

  const view = useMemo(() => {
    const states = machineStates(dataset, filters);
    return { states, availability: availability(states), visible: filterMachineStates(states, listFilters) };
  }, [dataset, filters, listFilters]);

  const setListFilters = useCallback(
    (next: MachineListFilters) => {
      setDraft(next);
      const params = new URLSearchParams(searchParams.toString());
      const values: Record<string, string | null> = {
        [MACHINE_LIST_PARAMS.query]: next.query || null,
        [MACHINE_LIST_PARAMS.line]: next.lineId,
        [MACHINE_LIST_PARAMS.status]: next.status,
      };
      for (const [key, value] of Object.entries(values)) {
        if (value === null) params.delete(key);
        else params.set(key, value);
      }
      const query = params.toString();
      router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
    },
    [pathname, router, searchParams],
  );

  const clearListFilters = () => setListFilters(EMPTY_MACHINE_LIST_FILTERS);
  const filtered = hasMachineListFilters(listFilters);
  const total = view.states.length;
  const hasUnobserved = view.availability.unobserved > 0;

  return (
    <>
      <section aria-labelledby="machine-summary-title" className="flex flex-col gap-4">
        <h2 id="machine-summary-title" className="sr-only">
          Machine summary for {describeFilters(filters)}
        </h2>
        <MachineSummary states={view.states} availability={view.availability} />
      </section>

      <section aria-labelledby="machine-list-title" className="flex flex-col gap-4">
        <h2 id="machine-list-title" className="sr-only">
          Machines
        </h2>
        <Card padding="md" role="search" aria-label="Filter machines" className="flex flex-col gap-3 lg:flex-row lg:items-center">
          <SearchInput
            aria-label="Search by machine ID or name"
            placeholder="Search by machine ID or name…"
            value={listFilters.query}
            onChange={(event) => setListFilters({ ...listFilters, query: event.target.value })}
            className="lg:flex-1"
          />
          <div className="grid grid-cols-1 gap-3 min-[360px]:grid-cols-2 lg:flex">
            <Select
              aria-label="Production line"
              value={listFilters.lineId ?? ""}
              onChange={(event) => setListFilters({ ...listFilters, lineId: event.target.value || null })}
              className="lg:w-52"
            >
              <option value="">All Lines</option>
              {linesInScope.map((line) => (
                <option key={line.id} value={line.id}>
                  {filters.plantId === null ? `${line.id} · ${plantLabel(line.plantId)}` : line.id}
                </option>
              ))}
            </Select>
            <Select
              aria-label="Machine status"
              value={listFilters.status ?? ""}
              onChange={(event) =>
                setListFilters({ ...listFilters, status: (event.target.value || null) as MachineListFilters["status"] })
              }
              className="lg:w-44"
            >
              <option value="">All Statuses</option>
              {MACHINE_STATUSES.map((status) => (
                <option key={status} value={status}>
                  {status}
                </option>
              ))}
              {hasUnobserved || listFilters.status === "no-data" ? <option value="no-data">No data</option> : null}
            </Select>
          </div>
          <div className="flex items-center justify-between gap-3 lg:ml-auto lg:justify-end">
            <p role="status" className="font-mono text-mono whitespace-nowrap text-on-surface-secondary">
              Showing {view.visible.length} of {total} machines
            </p>
            {filtered ? (
              <Button size="sm" variant="ghost" icon="restartAlt" onClick={clearListFilters}>
                Clear{" "}
                <span className="sr-only">machine filters</span>
              </Button>
            ) : null}
          </div>
        </Card>

        {total === 0 ? (
          <EmptyState title="No machines in this scope" description={`${describeFilters(filters)} has no machines in the demo data.`} />
        ) : view.visible.length === 0 ? (
          <NoResults itemLabel="machines" query={listFilters.query.trim() || undefined} onClear={clearListFilters} />
        ) : (
          <ul aria-label="Machines, exceptions first" className="grid min-w-0 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {view.visible.map((state) => (
              <MachineCard
                key={state.machine.id}
                state={state}
                alerts={alertsForMachine(dataset.alerts, state.machine.id, filters.date)}
                selected={drawer.value === state.machine.id}
                onInspect={drawer.open}
              />
            ))}
          </ul>
        )}
      </section>

      <MachineInspectionDrawer machineId={drawer.value} dataset={dataset} filters={filters} onClose={drawer.close} />
    </>
  );
}
