import type { HTMLAttributes, ReactNode } from "react";
import { cx } from "@/lib/cx";
import { toneClasses, type Tone } from "@/lib/status";

interface CardProps extends HTMLAttributes<HTMLElement> {
  /** Tinted exception card (e.g. fault/overdue). Default is a plain white surface. */
  tone?: Tone | "default";
  /** Stronger 2px border for the single most urgent item (e.g. M04 fault card). */
  emphasized?: boolean;
  padding?: "none" | "md" | "lg";
  as?: "div" | "section" | "article" | "li";
}

const paddingClasses = { none: "", md: "p-4", lg: "p-4 md:p-6" } as const;

// Full class names (not computed) so Tailwind can detect them.
const emphasizedBorder: Record<Tone, string> = {
  running: "border-running",
  idle: "border-idle",
  warning: "border-warning",
  critical: "border-critical",
  complete: "border-primary",
  neutral: "border-on-surface-secondary",
};

/** 12px-radius surface with a 1px border and minimal shadow (DESIGN.md elevation). */
export function Card({ tone = "default", emphasized = false, padding = "lg", as: Tag = "div", className, ...rest }: CardProps) {
  const tint =
    tone === "default" || tone === "neutral"
      ? "bg-surface border-border"
      : cx(toneClasses[tone].bg, emphasized ? emphasizedBorder[tone] : toneClasses[tone].border);
  return (
    <Tag
      className={cx("min-w-0 rounded-card border shadow-card", emphasized && "border-2", tint, paddingClasses[padding], className)}
      {...rest}
    />
  );
}

interface SectionHeaderProps {
  title: string;
  description?: ReactNode;
  /** Heading level within the page outline. Page title is the only h1. */
  level?: 2 | 3;
  id?: string;
  /** Right-aligned action (link/button/badge); wraps below on narrow widths. */
  action?: ReactNode;
  className?: string;
}

export function SectionHeader({ title, description, level = 2, id, action, className }: SectionHeaderProps) {
  const Heading = level === 2 ? "h2" : "h3";
  return (
    <div className={cx("flex flex-wrap items-start justify-between gap-x-4 gap-y-2", className)}>
      <div className="min-w-0">
        <Heading id={id} className={level === 2 ? "text-section text-on-surface" : "text-card text-on-surface"}>
          {title}
        </Heading>
        {description ? <p className="text-body text-on-surface-secondary">{description}</p> : null}
      </div>
      {action ? <div className="flex shrink-0 items-center gap-2">{action}</div> : null}
    </div>
  );
}
