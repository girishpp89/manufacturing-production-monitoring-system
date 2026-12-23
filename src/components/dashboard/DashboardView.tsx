"use client";

import dynamic from "next/dynamic";
import { useMemo, useState } from "react";
import { AcknowledgeAlertDialog } from "@/components/alerts/AcknowledgeAlertDialog";
import { LoadingState, Skeleton } from "@/components/feedback/states";
import { Card, SectionHeader } from "@/components/ui/Card";
import { MachineInspectionDrawer } from "@/components/machines/MachineInspectionDrawer";
import { useAppData } from "@/context/AppDataProvider";
import { useGlobalFilters } from "@/hooks/useGlobalFilters";
import { useQueryParamDrawer } from "@/hooks/useQueryParamDrawer";
import { describeFilters, plantLabel, shiftLabel } from "@/lib/filters";
import { QUERY } from "@/lib/routes";
import type { Alert } from "@/types/domain";
import { alertsInScope, sortAlerts } from "@/utils/alerts";
import { computeKpis, machineStates, ordersInScope, plantSummaries, productionTrend } from "@/utils/kpi";
import { compareByUrgency } from "@/utils/sorting";
import { DashboardKpis } from "./DashboardKpis";
import { MachineFloor } from "./MachineFloor";
import { PlantOverview } from "./PlantOverview";
import { PriorityAlerts } from "./PriorityAlerts";
import { RecentWorkOrders } from "./RecentWorkOrders";

// Recharts (~120 KB gzip, the largest dependency) is only needed for the trend chart, which
// is below the fold at every width. Loading it as its own chunk lets the KPIs, alerts, orders
// and floor schematic render without waiting for it (measured in Phase 11).
const TrendChart = dynamic(() => import("./TrendChart").then((module) => module.TrendChart), {
  loading: () => (
    <Card className="flex flex-col gap-4">
      <LoadingState label="Loading production trend…" className="flex flex-col gap-4">
        <Skeleton className="h-7 w-72 max-w-full" />
        <Skeleton className="h-80 rounded-card" />
      </LoadingState>
    </Card>
  ),
});

/**
 * Production dashboard (exception-first). Every panel is derived in one render from the
 * shared dataset and the URL filters, so a filter change or a saved edit updates all
 * panels together. Machine inspection lives in ?machine= (shareable, Back closes it).
 */
export function DashboardView() {
  const { dataset } = useAppData();
  const { filters } = useGlobalFilters();
  const machineDrawer = useQueryParamDrawer(QUERY.machine);
  const [alertToAcknowledge, setAlertToAcknowledge] = useState<Alert | null>(null);

  const view = useMemo(() => {
    const kpis = computeKpis(dataset, filters);
    const orders = ordersInScope(dataset.workOrders, filters).sort(compareByUrgency(kpis.reference.epoch));
    return {
      kpis,
      orders,
      states: machineStates(dataset, filters),
      plants: plantSummaries(dataset, filters),
      trend: productionTrend(dataset, filters),
      alerts: sortAlerts(alertsInScope(dataset.alerts, filters).filter((a) => !a.acknowledged)),
    };
  }, [dataset, filters]);

  const scope = `${plantLabel(filters.plantId)} · ${shiftLabel(filters.shiftId)}`;

  return (
    <>
      <section aria-labelledby="snapshot-title" className="flex flex-col gap-4">
        <SectionHeader
          id="snapshot-title"
          title="Operational Snapshot & Exceptions"
          description="Critical risks and shortfalls surfaced first"
          // Phones already show the context line in the page header, so the chip is ≥768px only.
          action={
            <span className="hidden max-w-full rounded-btn border border-border bg-surface-subtle px-3 py-1.5 font-mono text-mono break-words text-on-surface-secondary md:inline-block">
              Context: {describeFilters(filters)}
            </span>
          }
        />
        <DashboardKpis
          filters={filters}
          kpis={view.kpis}
          plants={view.plants}
          machineStates={view.states}
          onInspectMachine={machineDrawer.open}
        />
      </section>

      {/* Stacked below 1440px with Priority Alerts first (tablet and mobile frames: exception-first);
          DOM order follows, so keyboard and screen-reader order match what phone users see.
          From 1440px (the desktop frame) the orders table moves to the left column. */}
      <div className="grid min-w-0 gap-6 min-[90rem]:grid-cols-12">
        <div className="min-w-0 min-[90rem]:col-span-5 min-[90rem]:col-start-8 min-[90rem]:row-start-1">
          <PriorityAlerts alerts={view.alerts} filters={filters} onAcknowledge={setAlertToAcknowledge} />
        </div>
        <div className="min-w-0 min-[90rem]:col-span-7 min-[90rem]:col-start-1 min-[90rem]:row-start-1">
          <RecentWorkOrders orders={view.orders} totalInScope={view.orders.length} referenceEpoch={view.kpis.reference.epoch} filters={filters} />
        </div>
      </div>

      <Card as="section" aria-labelledby="floor-title" className="flex flex-col gap-4">
        <SectionHeader
          id="floor-title"
          title="Production Floor Machine Status"
          description="Schematic of plants and lines. Select a machine to inspect its condition and linked records."
        />
        <MachineFloor
          dataset={dataset}
          states={view.states}
          machines={view.kpis.machines}
          selectedId={machineDrawer.value}
          onSelect={machineDrawer.open}
        />
      </Card>

      <div className="grid min-w-0 gap-6 xl:grid-cols-12">
        <div className="min-w-0 xl:col-span-7">
          <TrendChart points={view.trend} selectedDate={filters.date} demoToday={dataset.metadata.defaultDate} scope={scope} />
        </div>
        <div className="min-w-0 xl:col-span-5">
          <PlantOverview plants={view.plants} scope={scope} />
        </div>
      </div>

      <MachineInspectionDrawer machineId={machineDrawer.value} dataset={dataset} filters={filters} onClose={machineDrawer.close} />
      <AcknowledgeAlertDialog alert={alertToAcknowledge} onClose={() => setAlertToAcknowledge(null)} />
    </>
  );
}
