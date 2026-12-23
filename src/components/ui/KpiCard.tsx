import type { ReactNode } from "react";
import { cx } from "@/lib/cx";
import { toneClasses, type Tone } from "@/lib/status";
import { Icon, type IconName } from "./Icon";

interface KpiCardProps {
  label: string;
  /** Shorter label for phones (<768px), as in the approved mobile frames. */
  shortLabel?: string;
  /** Pre-formatted display value (formatting happens in shared utils, never here). */
  value: string;
  /** Inline qualifier after the value, e.g. "(66.67% avail.)". */
  valueSuffix?: ReactNode;
  /** Context line under the value: units, breakdown or a link to the affected records. */
  context?: ReactNode;
  icon?: IconName;
  /** Exception tone tints the card and value; "default" is neutral. */
  tone?: Tone | "default";
  /**
   * "tinted": status summary style from the Machines frames: tone-tinted background and a
   * small uppercase label in the tone colour. Default: white card with a tone border.
   */
  variant?: "default" | "tinted";
  className?: string;
}

/**
 * One KPI as a <dt>/<dd> pair. Render inside <KpiGrid> (a <dl>) so screen readers
 * announce each label with its value.
 */
export function KpiCard({ label, shortLabel, value, valueSuffix, context, icon, tone = "default", variant = "default", className }: KpiCardProps) {
  const t = tone === "default" || tone === "neutral" ? null : toneClasses[tone];
  const tinted = variant === "tinted";
  return (
    <div
      className={cx(
        "flex min-w-0 flex-col gap-2 rounded-card border p-3 shadow-card sm:p-4 xl:p-5",
        t ? cx(t.border, tinted && (tone === "critical" || tone === "warning") ? t.bg : "bg-surface") : "border-border bg-surface",
        className,
      )}
    >
      {/* dt and dd must be direct children of the group <div> inside the <dl>; the decorative
          icon therefore sits inside the <dt>. */}
      <dt
        className={cx(
          "flex items-start justify-between gap-2 xl:gap-3",
          tinted ? cx("text-caption tracking-wide uppercase", t ? t.text : "text-on-surface-secondary") : "text-label text-on-surface-secondary",
        )}
      >
        <span className="min-w-0">
          {shortLabel ? (
            <>
              <span className="md:hidden">{shortLabel}</span>
              <span className="hidden md:inline">{label}</span>
            </>
          ) : (
            label
          )}
        </span>
        {icon ? (
          <span className={cx("inline-flex size-7 shrink-0 items-center justify-center rounded-btn xl:size-8", t ? cx(t.bg, t.text) : "bg-surface-subtle text-on-surface-secondary")}>
            <Icon name={icon} size={18} />
          </span>
        ) : null}
      </dt>
      <dd className="flex min-w-0 flex-col gap-1">
        <span className="flex flex-wrap items-baseline gap-x-2">
          <span className={cx("tabular text-kpi-compact break-words md:text-kpi", t ? t.text : "text-on-surface")}>{value}</span>
          {valueSuffix ? <span className={cx("text-label", t ? t.text : "text-on-surface-secondary")}>{valueSuffix}</span> : null}
        </span>
        {context ? <span className="text-caption text-on-surface-secondary">{context}</span> : null}
      </dd>
    </div>
  );
}

interface KpiGridProps {
  /** Accessible name for the group, e.g. "Operational snapshot". */
  label: string;
  className?: string;
  children: ReactNode;
}

export function KpiGrid({ label, className, children }: KpiGridProps) {
  return (
    <dl aria-label={label} className={cx("grid min-w-0 gap-4", className)}>
      {children}
    </dl>
  );
}
