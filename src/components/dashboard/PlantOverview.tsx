import { Card, SectionHeader } from "@/components/ui/Card";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { cx } from "@/lib/cx";
import { formatNumber, formatPercent } from "@/utils/format";
import type { PlantSummary } from "@/utils/kpi";

/** Planned / completed / rejected per plant with target achievement (respects the global scope). */
export function PlantOverview({ plants, scope }: { plants: PlantSummary[]; scope: string }) {
  return (
    <Card as="section" aria-labelledby="plant-overview-title" className="flex flex-col gap-4">
      <SectionHeader id="plant-overview-title" title="Plant-Wise Production Overview" description={`Planned vs. completed and rejected units · ${scope}`} />
      {/* Two plants side by side when the card spans the tablet width (tablet frame). */}
      <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-1">
        {plants.map(({ plant, totals }) => (
          <li key={plant.id} className="flex flex-col gap-3 rounded-card border border-border bg-surface-subtle p-4">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h3 className="text-card text-on-surface">{plant.name}</h3>
              <span className="font-mono text-mono text-primary">
                {totals.planned > 0 ? `${formatPercent(totals.achievementPct)} achieved` : "Nothing planned"}
              </span>
            </div>
            <ProgressBar
              value={totals.actual}
              max={totals.planned}
              label={`${plant.name} target achievement`}
              valueText={
                totals.planned > 0
                  ? `${formatNumber(totals.actual)} of ${formatNumber(totals.planned)} units, ${formatPercent(totals.achievementPct)}`
                  : "Nothing planned"
              }
            />
            <dl className="grid grid-cols-3 gap-2">
              {[
                { label: "Planned", value: totals.planned, highlight: false },
                { label: "Completed", value: totals.actual, highlight: false },
                { label: "Rejected", value: totals.rejected, highlight: totals.rejected > 0 },
              ].map(({ label, value, highlight }) => (
                <div key={label} className="min-w-0">
                  <dt className="text-caption text-on-surface-secondary">{label}</dt>
                  <dd className={cx("font-mono text-mono", highlight ? "text-critical" : "text-on-surface")}>{formatNumber(value)} units</dd>
                </div>
              ))}
            </dl>
          </li>
        ))}
      </ul>
    </Card>
  );
}
