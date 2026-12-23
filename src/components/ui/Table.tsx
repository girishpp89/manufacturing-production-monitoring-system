import type { ComponentProps, ReactNode } from "react";
import { cx } from "@/lib/cx";
import { Icon } from "./Icon";

interface TableProps extends ComponentProps<"table"> {
  /** Table caption (required for an accessible name). Visually hidden by default. */
  caption: string;
  captionVisible?: boolean;
}

/**
 * Data table on a card surface. Narrow widths use card layouts instead (per the approved
 * tablet/mobile frames). The wrapper scrolls horizontally only as a safety net, so a column
 * is never clipped out of reach.
 */
export function Table({ caption, captionVisible = false, className, children, ...rest }: TableProps) {
  return (
    <div className="min-w-0 overflow-x-auto rounded-card border border-border bg-surface shadow-card">
      <table className={cx("w-full border-collapse text-left text-body", className)} {...rest}>
        <caption className={captionVisible ? "px-4 py-3 text-left text-card" : "sr-only"}>{caption}</caption>
        {children}
      </table>
    </div>
  );
}

export function THead({ className, ...rest }: ComponentProps<"thead">) {
  return <thead className={cx("border-b border-border bg-surface-subtle", className)} {...rest} />;
}

export function TBody({ className, ...rest }: ComponentProps<"tbody">) {
  return <tbody className={cx("divide-y divide-border", className)} {...rest} />;
}

interface TRProps extends ComponentProps<"tr"> {
  /** Exception row tint (overdue/delayed rows pinned at top in the design). */
  tone?: "critical" | "warning";
}

export function TR({ tone, className, ...rest }: TRProps) {
  return (
    <tr
      className={cx(tone === "critical" && "bg-critical-bg/60", tone === "warning" && "bg-warning-bg/70", className)}
      {...rest}
    />
  );
}

export function TH({ className, scope = "col", ...rest }: ComponentProps<"th">) {
  return (
    <th
      scope={scope}
      className={cx("px-4 py-3 text-caption font-medium tracking-wide text-on-surface-secondary uppercase", className)}
      {...rest}
    />
  );
}

export function TD({ className, ...rest }: ComponentProps<"td">) {
  return <td className={cx("px-4 py-3 align-middle", className)} {...rest} />;
}

export type SortDirection = "ascending" | "descending";

interface SortHeaderProps<K extends string> {
  label: ReactNode;
  sortKey: K;
  /** Currently active sort key, or null when the default (urgency) order applies. */
  activeKey: K | null;
  direction: SortDirection;
  onSort: (key: K) => void;
  className?: string;
}

/**
 * Sortable column header: a real <button> inside the <th>, with aria-sort on the <th>
 * reflecting the current state. Inactive columns show a neutral "sortable" glyph.
 */
export function SortHeader<K extends string>({ label, sortKey, activeKey, direction, onSort, className }: SortHeaderProps<K>) {
  const active = activeKey === sortKey;
  return (
    <th scope="col" aria-sort={active ? direction : "none"} className={cx("px-2 py-1.5", className)}>
      <button
        type="button"
        onClick={() => onSort(sortKey)}
        className="inline-flex min-h-10 items-center gap-1 rounded-btn px-2 text-caption font-medium tracking-wide text-on-surface-secondary uppercase hover:bg-surface hover:text-on-surface"
      >
        {label}
        <Icon
          name={!active ? "unfoldMore" : direction === "ascending" ? "arrowUpward" : "arrowDownward"}
          size={16}
          className={active ? "text-primary" : undefined}
        />
      </button>
    </th>
  );
}
