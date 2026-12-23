"use client";

import { useId, useState } from "react";
import { Bar, BarChart, CartesianGrid, LabelList, Tooltip, XAxis, YAxis } from "recharts";
import { EmptyState } from "@/components/feedback/states";
import { Button } from "@/components/ui/Button";
import { Card, SectionHeader } from "@/components/ui/Card";
import { Table, TBody, TD, TH, THead } from "@/components/ui/Table";
import { chartColors } from "@/lib/tokens";
import { formatCalendarDate, formatNumber, formatPercent } from "@/utils/format";
import type { TrendPoint } from "@/utils/kpi";

interface TrendChartProps {
  points: TrendPoint[];
  /** Selected date (YYYY-MM-DD); labelled "Today" when it is the demo's current date. */
  selectedDate: string;
  demoToday: string;
  /** Scope label, e.g. "All Plants · All Shifts". */
  scope: string;
}

interface DateTickProps {
  x?: number | string;
  y?: number | string;
  payload?: { value?: string };
}

/** "22 Dec" with "(Today)" on a second line, so labels never collide on narrow charts. */
function DateTick({ x = 0, y = 0, payload }: DateTickProps) {
  const [day, marker] = String(payload?.value ?? "").split(" (");
  return (
    <text x={Number(x)} y={Number(y)} textAnchor="middle" fill={chartColors.strongText} fontSize={12}>
      <tspan x={Number(x)} dy="1em" fontWeight={marker ? 600 : 400}>
        {day}
      </tspan>
      {marker ? (
        <tspan x={Number(x)} dy="1.2em" fill={chartColors.text}>
          ({marker}
        </tspan>
      ) : null}
    </text>
  );
}

interface Row {
  date: string;
  label: string;
  planned: number | null;
  actual: number | null;
}

/**
 * Planned vs actual grouped columns per date (dates with data up to the selected date).
 * Values are printed on the bars, the tooltip repeats them, and a data table is one click
 * away; a date without orders shows "No data" instead of a zero bar. No animation.
 */
export function TrendChart({ points, selectedDate, demoToday, scope }: TrendChartProps) {
  const [showTable, setShowTable] = useState(false);
  const tableId = useId();
  const summaryId = useId();

  const rows: Row[] = points.map((p) => {
    const day = formatCalendarDate(p.date, "short");
    const suffix = p.date === selectedDate ? (p.date === demoToday ? " (Today)" : " (Selected)") : "";
    return { date: p.date, label: `${day}${suffix}`, planned: p.hasData ? p.planned : null, actual: p.hasData ? p.actual : null };
  });
  const first = points[0];
  const last = points.at(-1);
  const range = first && last ? `${formatCalendarDate(first.date, "short")}–${formatCalendarDate(last.date, "medium")}` : "";
  const summary = points
    .map((p) =>
      p.hasData
        ? `${formatCalendarDate(p.date, "short")}: ${formatNumber(p.planned)} planned, ${formatNumber(p.actual)} actual (${formatPercent(p.achievementPct)})`
        : `${formatCalendarDate(p.date, "short")}: no data`,
    )
    .join("; ");
  const hasAnyData = points.some((p) => p.hasData);

  return (
    <Card as="section" aria-labelledby="trend-title" className="flex flex-col gap-4">
      <SectionHeader
        id="trend-title"
        title="Production Trend: Planned vs. Actual"
        description={`Units per day, ${range} · ${scope}`}
        action={
          <ul className="flex flex-wrap gap-x-4 gap-y-1 text-caption text-on-surface-secondary" aria-label="Legend">
            <li className="flex items-center gap-1.5">
              <span aria-hidden="true" className="size-3 rounded-sm border border-border-input bg-border-strong" />
              Planned (units)
            </li>
            <li className="flex items-center gap-1.5">
              <span aria-hidden="true" className="size-3 rounded-sm bg-primary" />
              Actual (units)
            </li>
          </ul>
        }
      />

      {!hasAnyData ? (
        <EmptyState title="No production data" description="No work orders exist for this plant and shift up to the selected date." />
      ) : (
        <figure className="flex min-w-0 flex-col gap-3">
          <p id={summaryId} className="sr-only">
            Planned versus actual units. {summary}.
          </p>
          <div className="h-64 min-w-0 md:h-72" aria-hidden="false">
            <BarChart
              responsive
              data={rows}
              width="100%"
              height="100%"
              margin={{ top: 24, right: 8, bottom: 4, left: 0 }}
              barGap={6}
              barCategoryGap="28%"
              accessibilityLayer
              desc={`Planned versus actual units. ${summary}.`}
            >
              <CartesianGrid vertical={false} stroke={chartColors.grid} />
              <XAxis
                dataKey="label"
                tickLine={false}
                axisLine={{ stroke: chartColors.plannedStroke }}
                tick={DateTick}
                height={40}
                interval={0}
              />
              <YAxis
                width={44}
                tickLine={false}
                axisLine={false}
                tick={{ fill: chartColors.text, fontSize: 12 }}
                allowDecimals={false}
              />
              <Tooltip
                cursor={{ fill: "rgb(15 23 42 / 0.04)" }}
                formatter={(value, name) => [value == null ? "No data" : `${formatNumber(Number(value))} units`, name === "planned" ? "Planned" : "Actual"]}
                labelStyle={{ color: chartColors.strongText, fontWeight: 600 }}
                contentStyle={{ borderRadius: 8, borderColor: chartColors.grid, fontSize: 12 }}
              />
              <Bar dataKey="planned" name="planned" fill={chartColors.planned} stroke={chartColors.plannedStroke} strokeWidth={1} radius={[4, 4, 0, 0]} isAnimationActive={false}>
                <LabelList dataKey="planned" position="top" fill={chartColors.text} fontSize={12} />
              </Bar>
              <Bar dataKey="actual" name="actual" fill={chartColors.actual} radius={[4, 4, 0, 0]} isAnimationActive={false}>
                <LabelList dataKey="actual" position="top" fill={chartColors.strongText} fontSize={12} />
              </Bar>
            </BarChart>
          </div>
          <figcaption className="flex flex-wrap items-center justify-between gap-2 text-caption text-on-surface-secondary">
            <span>Actual includes rejected units.</span>
            <Button size="sm" aria-expanded={showTable} aria-controls={tableId} onClick={() => setShowTable((v) => !v)}>
              {showTable ? "Hide data table" : "Show data table"}
            </Button>
          </figcaption>
          <div id={tableId} hidden={!showTable}>
            <Table caption={`Planned vs actual units by date, ${scope}`}>
              <THead>
                <tr>
                  <TH>Date</TH>
                  <TH className="text-right">Planned</TH>
                  <TH className="text-right">Actual</TH>
                  <TH className="text-right">Achievement</TH>
                </tr>
              </THead>
              <TBody>
                {points.map((p) => (
                  <tr key={p.date}>
                    <TH scope="row" className="text-body font-normal tracking-normal text-on-surface normal-case">
                      {formatCalendarDate(p.date, "medium")}
                    </TH>
                    <TD className="text-right tabular">{p.hasData ? formatNumber(p.planned) : "No data"}</TD>
                    <TD className="text-right tabular">{p.hasData ? formatNumber(p.actual) : "No data"}</TD>
                    <TD className="text-right tabular">{p.hasData ? formatPercent(p.achievementPct) : "—"}</TD>
                  </tr>
                ))}
              </TBody>
            </Table>
          </div>
        </figure>
      )}
    </Card>
  );
}
