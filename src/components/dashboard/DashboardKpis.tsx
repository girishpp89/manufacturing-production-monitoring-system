"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { Icon } from "@/components/ui/Icon";
import { KpiCard, KpiGrid } from "@/components/ui/KpiCard";
import { hrefWithGlobalFilters, type GlobalFilters } from "@/lib/filters";
import { QUERY, routes } from "@/lib/routes";
import { formatNumber, formatPercent } from "@/utils/format";
import type { KpiSummary, MachineState, PlantSummary } from "@/utils/kpi";

interface DashboardKpisProps {
  filters: GlobalFilters;
  kpis: KpiSummary;
  plants: PlantSummary[];
  machineStates: MachineState[];
  onInspectMachine: (machineId: string) => void;
}

function ContextLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link href={href} className="inline-flex min-h-6 items-center gap-1 font-mono text-mono text-primary hover:underline">
      {children}
      <Icon name="arrowForward" size={14} />
    </Link>
  );
}

const units = (value: number) => formatNumber(value);

/**
 * Exception KPIs first (shortfall, overdue, availability, rejection), then volume KPIs
 * (planned, actual, achievement, active). Every value comes from computeKpis().
 */
export function DashboardKpis({ filters, kpis, plants, machineStates, onInspectMachine }: DashboardKpisProps) {
  const { production: p, machines: m } = kpis;
  const hasPlan = p.planned > 0;
  const overTarget = p.shortfall < 0;
  const faults = machineStates.filter((s) => s.snapshot?.status === "Fault");
  const firstFault = faults[0];
  const overdueCount = kpis.overdueOrderIds.length;

  const shortfallContext = !hasPlan
    ? "No production planned in this context"
    : overTarget
      ? `${formatPercent((-p.shortfall / p.planned) * 100)} ahead of ${units(p.planned)} planned`
      : `${formatPercent((p.shortfall / p.planned) * 100)} behind ${units(p.planned)} planned`;

  const availabilityContext = (
    <>
      {m.byStatus.Fault > 0 || m.byStatus.Maintenance > 0 ? (
        firstFault ? (
          <button
            type="button"
            onClick={() => onInspectMachine(firstFault.machine.id)}
            className="inline-flex min-h-6 cursor-pointer items-center gap-1 text-left font-mono text-mono text-primary hover:underline"
          >
            {m.byStatus.Fault} Fault ({faults.map((f) => f.machine.id).join(", ")}) · {m.byStatus.Maintenance} Maint.
            <Icon name="arrowForward" size={14} />
          </button>
        ) : (
          <span className="font-mono text-mono">{m.byStatus.Maintenance} in maintenance</span>
        )
      ) : (
        <span>No faults or maintenance</span>
      )}
      {m.unobserved > 0 ? <span className="block">{m.unobserved} without a snapshot</span> : null}
    </>
  );

  const rejectionContext =
    p.actual === 0
      ? "No units produced yet"
      : plants.length > 1
        ? `${p.rejected} rejected (${plants.map((s) => `${s.plant.name}: ${s.totals.rejected}`).join(" · ")})`
        : `${p.rejected} rejected of ${units(p.actual)} produced`;

  return (
    <KpiGrid label="Operational snapshot" className="grid-cols-1 min-[360px]:grid-cols-2 md:grid-cols-3 xl:grid-cols-4">
      <KpiCard
        label="Production Shortfall"
        shortLabel="Shortfall"
        value={hasPlan ? units(Math.abs(p.shortfall)) : "0"}
        valueSuffix={overTarget ? "units over" : "units"}
        icon="trendingDown"
        tone={hasPlan && p.shortfall > 0 ? "critical" : "default"}
        context={shortfallContext}
      />
      <KpiCard
        label="Overdue Orders"
        value={String(overdueCount)}
        icon="schedule"
        tone={overdueCount > 0 ? "critical" : "default"}
        context={
          overdueCount > 0 ? (
            <ContextLink href={hrefWithGlobalFilters(routes.workOrders, filters, { [QUERY.view]: "exceptions" })}>
              {kpis.overdueOrderIds.join(", ")} · Review
            </ContextLink>
          ) : (
            "No overdue orders"
          )
        }
      />
      <KpiCard
        label="Machine Availability"
        shortLabel="Availability"
        value={m.observed > 0 ? `${m.available}/${m.observed}` : "N/A"}
        valueSuffix={m.observed > 0 ? `(${formatPercent(m.availabilityPct)} avail.)` : undefined}
        icon="precisionManufacturing"
        tone={m.byStatus.Fault > 0 || m.byStatus.Maintenance > 0 ? "warning" : "default"}
        context={availabilityContext}
      />
      <KpiCard
        label="Quality Rejection"
        shortLabel="Rejection Rate"
        value={formatPercent(p.rejectionPct)}
        icon="factCheck"
        context={rejectionContext}
      />
      <KpiCard
        label="Planned Production"
        shortLabel="Planned"
        value={units(p.planned)}
        valueSuffix="units"
        icon="event"
        context="Target units in this context"
      />
      <KpiCard
        label="Actual Production"
        shortLabel="Actual"
        value={units(p.actual)}
        valueSuffix="units"
        icon="inventory2"
        context={`Produced, incl. ${p.rejected} rejected`}
      />
      <KpiCard
        label="Target Achievement"
        shortLabel="Achievement"
        value={formatPercent(p.achievementPct)}
        icon="trendingUp"
        context="Actual ÷ planned · 100% target"
      />
      <KpiCard
        label="Active Work Orders"
        shortLabel="Active Orders"
        value={String(kpis.activeOrders)}
        icon="assignment"
        className="md:col-span-2 xl:col-span-1"
        context={`${kpis.runningOrders} Running · ${kpis.delayedOrders} Delayed`}
      />
    </KpiGrid>
  );
}
