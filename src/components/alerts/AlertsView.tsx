"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useMemo, useRef, useState } from "react";
import { EmptyState, NoResults } from "@/components/feedback/states";
import { StatusBadge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Select } from "@/components/ui/inputs";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/Table";
import { useAppData } from "@/context/AppDataProvider";
import { useGlobalFilters } from "@/hooks/useGlobalFilters";
import { useQueryParamDrawer } from "@/hooks/useQueryParamDrawer";
import { cx } from "@/lib/cx";
import { describeFilters } from "@/lib/filters";
import { QUERY } from "@/lib/routes";
import type { Alert } from "@/types/domain";
import { SEVERITIES } from "@/types/status";
import {
  ALERT_LIST_PARAMS,
  alertsInScope,
  EMPTY_ALERT_LIST_FILTERS,
  filterAlerts,
  parseAlertListFilters,
  sortAlerts,
  unacknowledgedBySeverity,
  type AlertListFilters,
} from "@/utils/alerts";
import { formatDateTime } from "@/utils/format";
import { AcknowledgeAlertDialog } from "./AcknowledgeAlertDialog";
import { AlertDetailDrawer } from "./AlertDetailDrawer";

/** "M04 / WO-102", each reference once. */
function references(alert: Alert): string {
  return [alert.referenceId, alert.relatedWorkOrderId].filter((v, i, all): v is string => !!v && all.indexOf(v) === i).join(" / ");
}

function rowTone(alert: Alert): "critical" | "warning" | undefined {
  if (alert.acknowledged) return undefined;
  return alert.severity === "Critical" ? "critical" : alert.severity === "High" ? "warning" : undefined;
}

interface ActionsProps {
  alert: Alert;
  onView: (id: string) => void;
  /** `returnTo` receives focus after a confirmed acknowledgement replaces the button. */
  onAcknowledge: (alert: Alert, returnTo: HTMLElement | null) => void;
  /** Table and cards both render at once (CSS picks one); keeps their IDs unique. */
  layout: "table" | "card";
}

/** View Details and Acknowledge; an acknowledged alert keeps a disabled, explained button. */
function AlertActions({ alert, onView, onAcknowledge, layout }: ActionsProps) {
  const ackNote = `${alert.id}-${layout}-ack-note`;
  const viewRef = useRef<HTMLButtonElement>(null);
  return (
    <div className="flex flex-wrap items-center justify-end gap-2">
      <Button ref={viewRef} size="sm" aria-haspopup="dialog" onClick={() => onView(alert.id)}>
        View Details <span className="sr-only">for {alert.id}</span>
      </Button>
      {alert.acknowledged ? (
        <>
          <Button size="sm" disabled aria-describedby={ackNote}>
            Acknowledged
          </Button>
          <span id={ackNote} className="sr-only">
            {alert.id} is already acknowledged; there is nothing more to record.
          </span>
        </>
      ) : (
        <Button size="sm" variant="primary" aria-haspopup="dialog" onClick={() => onAcknowledge(alert, viewRef.current)}>
          Acknowledge <span className="sr-only">{alert.id}</span>
        </Button>
      )}
    </div>
  );
}

/**
 * Alerts & Exceptions. Scope follows the global Plant / Shift / Date filters (alerts belong
 * to their origin context); severity and acknowledgement filters are local and kept in the
 * URL. Unacknowledged first, then severity, then oldest. Acknowledged alerts stay listed.
 * Details open in ?alert= (linkable; Back closes it).
 */
export function AlertsView() {
  const { dataset } = useAppData();
  const { filters } = useGlobalFilters();
  const searchParams = useSearchParams();
  const pathname = usePathname();
  const router = useRouter();
  const drawer = useQueryParamDrawer(QUERY.alert);
  const [toAcknowledge, setToAcknowledge] = useState<Alert | null>(null);
  // From a list row, focus returns to that row's View Details; from the drawer, to the drawer.
  const returnFocusRef = useRef<HTMLElement | null>(null);
  const requestAcknowledge = useCallback((alert: Alert, returnTo: HTMLElement | null = null) => {
    returnFocusRef.current = returnTo;
    setToAcknowledge(alert);
  }, []);
  const [list, setDraft] = useState(() => parseAlertListFilters(searchParams));

  const view = useMemo(() => {
    const inScope = sortAlerts(alertsInScope(dataset.alerts, filters));
    return { inScope, visible: filterAlerts(inScope, list), bySeverity: unacknowledgedBySeverity(inScope) };
  }, [dataset.alerts, filters, list]);

  const setList = useCallback(
    (next: AlertListFilters) => {
      setDraft(next);
      const params = new URLSearchParams(searchParams.toString());
      for (const [key, value] of [
        [ALERT_LIST_PARAMS.severity, next.severity],
        [ALERT_LIST_PARAMS.status, next.status],
      ] as const) {
        if (value === null) params.delete(key);
        else params.set(key, value);
      }
      const query = params.toString();
      router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
    },
    [pathname, router, searchParams],
  );

  const unacknowledged = view.bySeverity.Critical + view.bySeverity.High + view.bySeverity.Info;
  const split = SEVERITIES.filter((s) => view.bySeverity[s] > 0)
    .map((s) => `${view.bySeverity[s]} ${s}`)
    .join(" · ");
  const filtered = list.severity !== null || list.status !== null;
  // The open alert, kept current so the dialog reflects a fresh acknowledgement.
  const acknowledgeTarget = toAcknowledge ? (dataset.alerts.find((a) => a.id === toAcknowledge.id) ?? null) : null;

  return (
    <>
      <Card as="section" aria-labelledby="alert-summary-title" padding="md" className="flex flex-col gap-4 xl:flex-row xl:items-center">
        <h2 id="alert-summary-title" className="sr-only">
          Alert summary for {describeFilters(filters)}
        </h2>
        <div
          className={cx(
            "flex shrink-0 flex-col gap-1 rounded-card border px-4 py-3",
            unacknowledged > 0 ? "border-critical-border bg-critical-bg" : "border-running-border bg-running-bg",
          )}
        >
          <p className={cx("text-caption tracking-wide uppercase", unacknowledged > 0 ? "text-critical" : "text-running")}>Unacknowledged alerts</p>
          <p className="flex flex-wrap items-baseline gap-2">
            <span className={cx("tabular text-kpi", unacknowledged > 0 ? "text-critical" : "text-running")}>{unacknowledged}</span>
            {split ? <span className="font-mono text-mono text-on-surface">({split})</span> : null}
          </p>
        </div>
        <p className="min-w-0 flex-1 text-body text-on-surface-secondary">
          Unacknowledged alerts are listed first. Acknowledging records that a supervisor has reviewed the alert; the underlying fault or delay stays
          active until it is resolved on the floor.
        </p>
        <div role="search" aria-label="Filter alerts" className="grid grid-cols-1 gap-3 min-[360px]:grid-cols-2 xl:flex xl:shrink-0">
          <Select
            aria-label="Severity"
            value={list.severity ?? ""}
            onChange={(e) => setList({ ...list, severity: (e.target.value || null) as AlertListFilters["severity"] })}
            className="xl:w-40"
          >
            <option value="">All Severities</option>
            {SEVERITIES.map((severity) => (
              <option key={severity} value={severity}>
                {severity}
              </option>
            ))}
          </Select>
          <Select
            aria-label="Acknowledgement status"
            value={list.status ?? ""}
            onChange={(e) => setList({ ...list, status: (e.target.value || null) as AlertListFilters["status"] })}
            className="xl:w-48"
          >
            <option value="">All Statuses</option>
            <option value="unacknowledged">Unacknowledged</option>
            <option value="acknowledged">Acknowledged</option>
          </Select>
        </div>
      </Card>

      <section aria-labelledby="alert-list-title" className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="alert-list-title" className="text-section text-on-surface">
            Alerts
          </h2>
          <div className="flex items-center gap-3">
            <p role="status" className="font-mono text-mono text-on-surface-secondary">
              Showing {view.visible.length} of {view.inScope.length} alerts
            </p>
            {filtered ? (
              <Button size="sm" variant="ghost" icon="restartAlt" onClick={() => setList(EMPTY_ALERT_LIST_FILTERS)}>
                Clear{" "}
                <span className="sr-only">alert filters</span>
              </Button>
            ) : null}
          </div>
        </div>

        {view.inScope.length === 0 ? (
          <EmptyState
            icon="taskAlt"
            title="No alerts in this context"
            description={`No alerts were raised for ${describeFilters(filters)}.`}
          />
        ) : view.visible.length === 0 ? (
          <NoResults itemLabel="alerts" onClear={() => setList(EMPTY_ALERT_LIST_FILTERS)} />
        ) : (
          <>
            {/* ≥1440px: table as in the Figma frame. */}
            <div className="hidden min-[90rem]:block">
              <Table caption="Alerts: unacknowledged first, then by severity and time">
                <THead>
                  <tr>
                    <TH>Alert ID</TH>
                    <TH>Severity</TH>
                    <TH>Message / related</TH>
                    <TH>Raised</TH>
                    <TH>Status</TH>
                    <TH className="text-right">Actions</TH>
                  </tr>
                </THead>
                <TBody>
                  {view.visible.map((alert) => (
                    <TR key={alert.id} tone={rowTone(alert)} data-alert-id={alert.id}>
                      <TD className="font-mono text-mono whitespace-nowrap">{alert.id}</TD>
                      <TD>
                        <StatusBadge kind="severity" value={alert.severity} />
                      </TD>
                      <TD>
                        <span className={cx("block", alert.acknowledged ? "text-body text-on-surface-secondary" : "text-label text-on-surface")}>
                          {alert.message}
                        </span>
                        <span className="block font-mono text-mono text-on-surface-secondary">{references(alert)}</span>
                      </TD>
                      <TD className="font-mono text-mono whitespace-nowrap">{formatDateTime(alert.timestamp)}</TD>
                      <TD>
                        <StatusBadge kind="acknowledgement" value={alert.acknowledged ? "Acknowledged" : "Unacknowledged"} severity={alert.severity} />
                      </TD>
                      <TD>
                        <AlertActions alert={alert} onView={drawer.open} onAcknowledge={requestAcknowledge} layout="table" />
                      </TD>
                    </TR>
                  ))}
                </TBody>
              </Table>
            </div>

            {/* <1440px: cards. */}
            <ul aria-label="Alerts: unacknowledged first, then by severity and time" className="grid gap-3 md:grid-cols-2 min-[90rem]:hidden">
              {view.visible.map((alert) => {
                const tone = rowTone(alert);
                return (
                  <li
                    key={alert.id}
                    data-alert-id={alert.id}
                    className={cx(
                      "flex min-w-0 flex-col gap-3 rounded-card border p-4 shadow-card",
                      tone === "critical" ? "border-critical-border bg-critical-bg" : tone === "warning" ? "border-warning-border bg-warning-bg" : "border-border bg-surface",
                    )}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <p className="font-mono text-mono text-on-surface-secondary">
                        {alert.id} · {references(alert)}
                      </p>
                      <span className="flex flex-wrap gap-1">
                        <StatusBadge kind="severity" value={alert.severity} />
                        <StatusBadge kind="acknowledgement" value={alert.acknowledged ? "Acknowledged" : "Unacknowledged"} severity={alert.severity} />
                      </span>
                    </div>
                    <h3 className={alert.acknowledged ? "text-body text-on-surface-secondary" : "text-card text-on-surface"}>{alert.message}</h3>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="font-mono text-mono text-on-surface-secondary">{formatDateTime(alert.timestamp)}</p>
                      <AlertActions alert={alert} onView={drawer.open} onAcknowledge={requestAcknowledge} layout="card" />
                    </div>
                  </li>
                );
              })}
            </ul>
          </>
        )}
      </section>

      <AlertDetailDrawer
        alertId={drawer.value}
        dataset={dataset}
        filters={filters}
        pathname={pathname}
        onClose={drawer.close}
        onAcknowledge={requestAcknowledge}
      />
      <AcknowledgeAlertDialog
        alert={acknowledgeTarget && !acknowledgeTarget.acknowledged ? acknowledgeTarget : null}
        onClose={() => setToAcknowledge(null)}
        returnFocusRef={returnFocusRef}
      />
    </>
  );
}
