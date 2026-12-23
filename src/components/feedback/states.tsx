import type { ReactNode } from "react";
import { Button } from "@/components/ui/Button";
import { Icon, type IconName } from "@/components/ui/Icon";
import { cx } from "@/lib/cx";

/** Static placeholder block (no shimmer animation). Always decorative. */
export function Skeleton({ className }: { className?: string }) {
  return <div aria-hidden="true" className={cx("rounded-btn bg-surface-subtle ring-1 ring-border ring-inset", className)} />;
}

/** Labelled loading region: announces `label` once; children are skeletons sized like the real content. */
export function LoadingState({ label, children, className }: { label: string; children: ReactNode; className?: string }) {
  return (
    <div role="status" aria-busy="true" className={cx("min-w-0", className)}>
      <span className="sr-only">{label}</span>
      {children}
    </div>
  );
}

interface MessageStateProps {
  icon: IconName;
  title: string;
  description?: ReactNode;
  action?: ReactNode;
  className?: string;
}

function MessageState({ icon, title, description, action, className }: MessageStateProps) {
  return (
    <div className={cx("flex flex-col items-center gap-3 rounded-card border border-dashed border-border-strong bg-surface px-4 py-8 text-center", className)}>
      <span className="inline-flex size-10 items-center justify-center rounded-full bg-surface-subtle text-on-surface-secondary">
        <Icon name={icon} size={22} />
      </span>
      <div className="max-w-prose">
        <p className="text-card text-on-surface">{title}</p>
        {description ? <p className="text-body text-on-surface-secondary">{description}</p> : null}
      </div>
      {action}
    </div>
  );
}

/** True empty: no records exist for the selected context (not caused by local search/filters). */
export function EmptyState(props: Omit<MessageStateProps, "icon"> & { icon?: IconName }) {
  return <MessageState {...props} icon={props.icon ?? "inventory2"} />;
}

interface NoResultsProps {
  /** e.g. "work orders" */
  itemLabel: string;
  query?: string;
  onClear: () => void;
  clearLabel?: string;
  className?: string;
}

/** Records exist, but local search/filters exclude all of them. Offers a clear action. */
export function NoResults({ itemLabel, query, onClear, clearLabel = "Clear filters", className }: NoResultsProps) {
  return (
    <MessageState
      icon="search"
      className={className}
      title={`No ${itemLabel} match`}
      description={
        query ? (
          <>
            Nothing matches “<span className="font-medium text-on-surface">{query}</span>” with the current filters.
          </>
        ) : (
          "Nothing matches the current filters."
        )
      }
      action={<Button onClick={onClear}>{clearLabel}</Button>}
    />
  );
}

interface ErrorStateProps {
  title: string;
  description?: ReactNode;
  onRetry?: () => void;
  retryLabel?: string;
  /** Inline variant for use inside dialogs and cards. */
  compact?: boolean;
  className?: string;
}

/** Recoverable failure. Announced assertively; Retry must re-run the failed operation. */
export function ErrorState({ title, description, onRetry, retryLabel = "Try again", compact = false, className }: ErrorStateProps) {
  return (
    <div
      role="alert"
      className={cx(
        "flex rounded-card border border-critical-border bg-critical-bg text-left",
        compact ? "flex-wrap items-center gap-3 p-3" : "flex-col items-start gap-3 p-4 md:p-6",
        className,
      )}
    >
      <div className="flex min-w-0 flex-1 items-start gap-2">
        <Icon name="error" size={20} className="mt-0.5 text-critical" />
        <div className="min-w-0">
          <p className={cx("text-critical", compact ? "text-label" : "text-card")}>{title}</p>
          {description ? <p className="text-body text-on-surface">{description}</p> : null}
        </div>
      </div>
      {onRetry ? (
        <Button size={compact ? "sm" : "md"} icon="restartAlt" onClick={onRetry}>
          {retryLabel}
        </Button>
      ) : null}
    </div>
  );
}
