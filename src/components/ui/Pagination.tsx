"use client";

import { cx } from "@/lib/cx";
import { Button } from "./Button";

interface PaginationProps {
  /** 1-based current page (callers clamp it when rows change). */
  page: number;
  pageSize: number;
  totalItems: number;
  /** Plural noun for the range text, e.g. "work orders". */
  itemLabel: string;
  onPageChange: (page: number) => void;
  className?: string;
}

export function pageCount(totalItems: number, pageSize: number): number {
  return Math.max(1, Math.ceil(totalItems / pageSize));
}

/** "Showing 1–6 of 8 work orders" (or "No work orders" when empty). */
export function rangeText(page: number, pageSize: number, totalItems: number, itemLabel: string): string {
  if (totalItems === 0) return `No ${itemLabel}`;
  const first = (page - 1) * pageSize + 1;
  const last = Math.min(page * pageSize, totalItems);
  return `Showing ${first}–${last} of ${totalItems} ${itemLabel}`;
}

export function Pagination({ page, pageSize, totalItems, itemLabel, onPageChange, className }: PaginationProps) {
  const pages = pageCount(totalItems, pageSize);
  return (
    <div className={cx("flex flex-wrap items-center justify-between gap-3", className)}>
      {/* Polite live region so page/filter changes announce the new range. */}
      <p className="text-body text-on-surface-secondary" aria-live="polite">
        {rangeText(page, pageSize, totalItems, itemLabel)}
      </p>
      <nav aria-label={`${itemLabel} pages`}>
        <ul className="flex items-center gap-2">
          <li>
            <Button size="sm" disabled={page <= 1} onClick={() => onPageChange(page - 1)}>
              Previous
            </Button>
          </li>
          {Array.from({ length: pages }, (_, index) => index + 1).map((number) => (
            <li key={number}>
              <button
                type="button"
                onClick={() => onPageChange(number)}
                aria-current={number === page ? "page" : undefined}
                aria-label={`Page ${number}`}
                className={cx(
                  "inline-flex size-10 items-center justify-center rounded-btn text-label",
                  number === page ? "bg-primary text-on-primary" : "border border-border-strong bg-surface hover:bg-surface-subtle",
                )}
              >
                {number}
              </button>
            </li>
          ))}
          <li>
            <Button size="sm" disabled={page >= pages} onClick={() => onPageChange(page + 1)}>
              Next
            </Button>
          </li>
        </ul>
      </nav>
    </div>
  );
}
