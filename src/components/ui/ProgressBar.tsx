import { cx } from "@/lib/cx";
import type { Tone } from "@/lib/status";

const fillClasses: Record<Tone | "primary", string> = {
  primary: "bg-primary",
  running: "bg-running",
  idle: "bg-idle",
  warning: "bg-warning",
  critical: "bg-critical",
  complete: "bg-running",
  neutral: "bg-on-surface-secondary",
};

interface ProgressBarProps {
  value: number;
  max: number;
  /** Accessible name, e.g. "WO-102 progress". */
  label: string;
  /** Spoken value, e.g. "20 of 80 units, 25%". Visible text is rendered by the caller. */
  valueText: string;
  tone?: Tone | "primary";
  size?: "sm" | "md";
  className?: string;
}

/** Determinate progress (clamped to 0–100% visually; aria values keep the real numbers). */
export function ProgressBar({ value, max, label, valueText, tone = "primary", size = "md", className }: ProgressBarProps) {
  const ratio = max > 0 ? Math.min(Math.max(value / max, 0), 1) : 0;
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={max}
      aria-valuenow={value}
      aria-valuetext={valueText}
      className={cx(
        "w-full min-w-0 overflow-hidden rounded-full bg-surface-subtle ring-1 ring-border-strong ring-inset",
        size === "sm" ? "h-1.5" : "h-2",
        className,
      )}
    >
      <div className={cx("h-full rounded-full", fillClasses[tone])} style={{ width: `${ratio * 100}%` }} />
    </div>
  );
}
