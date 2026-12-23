"use client";

import { EmptyState } from "@/components/feedback/states";
import { Badge } from "@/components/ui/Badge";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Card, SectionHeader } from "@/components/ui/Card";
import { Icon } from "@/components/ui/Icon";
import { cx } from "@/lib/cx";
import { hrefWithGlobalFilters, type GlobalFilters } from "@/lib/filters";
import { QUERY, routes } from "@/lib/routes";
import { severityVisual, toneClasses } from "@/lib/status";
import type { Alert } from "@/types/domain";
import { formatTime } from "@/utils/format";

export const PRIORITY_ALERT_LIMIT = 3;

interface PriorityAlertsProps {
  /** Unacknowledged in-scope alerts, sorted (utils/alerts sortAlerts). */
  alerts: Alert[];
  filters: GlobalFilters;
  onAcknowledge: (alert: Alert) => void;
}

const cardTone = {
  Critical: "border-critical-border bg-critical-bg",
  High: "border-warning-border bg-warning-bg",
  Info: "border-border bg-surface-subtle",
} as const;

/**
 * Unacknowledged exceptions in severity/age order. Critical alerts can be acknowledged
 * here (with confirmation); others link to their detail in Alerts.
 */
export function PriorityAlerts({ alerts, filters, onAcknowledge }: PriorityAlertsProps) {
  const shown = alerts.slice(0, PRIORITY_ALERT_LIMIT);
  const allAlerts = hrefWithGlobalFilters(routes.alerts, filters);

  return (
    <Card as="section" aria-labelledby="priority-alerts-title" className="flex flex-col gap-4">
      <SectionHeader
        id="priority-alerts-title"
        title="Priority Alerts"
        description="Unacknowledged exceptions, most severe first"
        action={
          <Badge tone={alerts.length > 0 ? "critical" : "running"} className="font-mono">
            {alerts.length} unacknowledged
          </Badge>
        }
      />

      {shown.length === 0 ? (
        <EmptyState
          icon="taskAlt"
          title="No unacknowledged alerts"
          description="Every alert in this context has been reviewed. Acknowledged alerts stay available in Alerts."
        />
      ) : (
        <ul className="flex flex-col gap-3">
          {shown.map((alert) => {
            const visual = severityVisual[alert.severity];
            const critical = alert.severity === "Critical";
            return (
              <li key={alert.id} className={cx("flex flex-wrap items-center gap-3 rounded-card border p-4", cardTone[alert.severity])}>
                <Icon name={visual.icon ?? "info"} size={22} className={cx("shrink-0", toneClasses[visual.tone].text)} />
                <div className="min-w-0 flex-1 basis-40">
                  <p className="text-label text-on-surface">
                    <span className="font-mono">{alert.id}</span> · {alert.message}
                  </p>
                  <p className="text-caption text-on-surface-secondary">
                    <span className="sr-only">Severity </span>
                    {alert.severity} · Unacknowledged · {formatTime(alert.timestamp)}
                  </p>
                </div>
                {critical ? (
                  <Button variant="primary" size="sm" className="max-md:w-full" onClick={() => onAcknowledge(alert)}>
                    Acknowledge <span className="sr-only">{alert.id}</span>
                  </Button>
                ) : (
                  <ButtonLink href={hrefWithGlobalFilters(routes.alerts, filters, { [QUERY.alert]: alert.id })} size="sm">
                    View <span className="sr-only">{alert.id} details</span>
                  </ButtonLink>
                )}
              </li>
            );
          })}
        </ul>
      )}

      <ButtonLink href={allAlerts} className="mt-auto w-full">
        View All Alerts{alerts.length > shown.length ? ` (${alerts.length - shown.length} more)` : ""}
      </ButtonLink>
    </Card>
  );
}
