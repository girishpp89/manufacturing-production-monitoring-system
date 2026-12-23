"use client";

// Development-only: renders each shared component in its states for visual QA at
// 1440 / 768 / 390 / 320. Sample values mirror the seed but are illustrative only.
import { useState } from "react";
import { EmptyState, ErrorState, LoadingState, NoResults, Skeleton } from "@/components/feedback/states";
import { useToast } from "@/components/feedback/Toast";
import { Badge, StatusBadge } from "@/components/ui/Badge";
import { Button, IconButton } from "@/components/ui/Button";
import { Card, SectionHeader } from "@/components/ui/Card";
import { ConfirmationDialog } from "@/components/ui/ConfirmationDialog";
import { Dialog } from "@/components/ui/Dialog";
import { FormField } from "@/components/ui/FormField";
import { SearchInput, Select, Textarea, TextInput } from "@/components/ui/inputs";
import { KpiCard, KpiGrid } from "@/components/ui/KpiCard";
import { Pagination } from "@/components/ui/Pagination";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { SortHeader, Table, TBody, TD, TH, THead, TR, type SortDirection } from "@/components/ui/Table";
import { MACHINE_STATUSES, ORDER_STATUSES, PRIORITIES, SEVERITIES } from "@/types/status";

export function ComponentReview() {
  const { showToast } = useToast();
  const [dialog, setDialog] = useState<"none" | "modal" | "drawer" | "confirm">("none");
  const [page, setPage] = useState(1);
  const [sort, setSort] = useState<{ key: "id" | "due"; direction: SortDirection }>({ key: "due", direction: "ascending" });

  return (
    <div className="flex flex-col gap-8">
      <header>
        <h1 className="text-page-title">Component review</h1>
        <p className="text-body text-on-surface-secondary">Development-only QA page. Not part of the product navigation.</p>
      </header>

      <section aria-labelledby="buttons" className="flex flex-col gap-3">
        <SectionHeader id="buttons" title="Buttons" />
        <div className="flex flex-wrap gap-3">
          <Button variant="primary">Save Changes</Button>
          <Button>Cancel</Button>
          <Button variant="destructive">Remove</Button>
          <Button variant="ghost" icon="arrowForward" iconPosition="end">
            View All Orders
          </Button>
          <Button variant="primary" loading>
            Save Changes
          </Button>
          <Button disabled>Acknowledged</Button>
          <Button size="sm">Details</Button>
          <IconButton icon="notifications" label="Notifications" />
          <IconButton icon="close" label="Close" variant="ghost" />
        </div>
      </section>

      <section aria-labelledby="badges" className="flex flex-col gap-3">
        <SectionHeader id="badges" title="Status badges" description="Every state pairs text with an icon." />
        <div className="flex flex-wrap gap-2">
          {MACHINE_STATUSES.map((s) => (
            <StatusBadge key={s} kind="machine" value={s} />
          ))}
          {ORDER_STATUSES.map((s) => (
            <StatusBadge key={s} kind="order" value={s} />
          ))}
          <StatusBadge kind="overdue" />
        </div>
        <div className="flex flex-wrap gap-2">
          {PRIORITIES.map((p) => (
            <StatusBadge key={p} kind="priority" value={p} />
          ))}
          {SEVERITIES.map((s) => (
            <StatusBadge key={s} kind="severity" value={s} />
          ))}
          <StatusBadge kind="acknowledgement" value="Unacknowledged" severity="Critical" />
          <StatusBadge kind="acknowledgement" value="Acknowledged" severity="Info" />
          <StatusBadge kind="machine" value="Fault" emphasis="solid" />
          <Badge tone="critical">3 Active</Badge>
        </div>
      </section>

      <section aria-labelledby="kpis" className="flex flex-col gap-3">
        <SectionHeader id="kpis" title="KPI cards" />
        <KpiGrid label="Sample KPIs" className="grid-cols-1 sm:grid-cols-2 xl:grid-cols-4">
          <KpiCard label="Production Shortfall" value="180 units" context="22.5% behind 800 planned" icon="trendingDown" tone="critical" />
          <KpiCard label="Overdue Orders" value="2" context="WO-102, WO-106" icon="schedule" tone="critical" />
          <KpiCard label="Machine Availability" value="4/6" valueSuffix="(66.67% avail.)" context="1 Fault (M04) · 1 Maint." icon="precisionManufacturing" tone="warning" />
          <KpiCard label="Quality Rejection" value="2.74%" context="17 rejected (Plant A: 12 · Plant B: 5)" icon="analytics" />
        </KpiGrid>
      </section>

      <section aria-labelledby="forms" className="flex flex-col gap-3">
        <SectionHeader id="forms" title="Form controls" />
        <Card className="grid gap-4 md:grid-cols-2">
          <FormField label="Search">{(f) => <SearchInput {...f} placeholder="Search ID or product…" />}</FormField>
          <FormField label="New Status" required>
            {(f) => (
              <Select {...f} defaultValue="Delayed">
                {ORDER_STATUSES.map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </Select>
            )}
          </FormField>
          <FormField label="Operator">{(f) => <TextInput {...f} defaultValue="Vikram Shah" />}</FormField>
          <FormField label="Delay Reason" labelHint="(Required when Delayed)" required error="Enter a delay reason (spaces only are not accepted).">
            {(f) => <Textarea {...f} defaultValue="   " />}
          </FormField>
        </Card>
      </section>

      <section aria-labelledby="progress" className="flex flex-col gap-3">
        <SectionHeader id="progress" title="Progress" />
        <Card className="flex flex-col gap-3">
          <ProgressBar value={20} max={80} tone="critical" label="WO-102 progress" valueText="20 of 80 units, 25%" />
          <ProgressBar value={90} max={130} tone="warning" label="WO-106 progress" valueText="90 of 130 units, 69%" />
          <ProgressBar value={80} max={100} label="WO-101 progress" valueText="80 of 100 units, 80%" size="sm" />
        </Card>
      </section>

      <section aria-labelledby="table" className="flex flex-col gap-3">
        <SectionHeader id="table" title="Table, sort and pagination" />
        <Table caption="Sample work orders">
          <THead>
            <tr>
              <SortHeader
                label="Work Order ID"
                sortKey="id"
                activeKey={sort.key}
                direction={sort.direction}
                onSort={(key) => setSort((s) => ({ key, direction: s.key === key && s.direction === "ascending" ? "descending" : "ascending" }))}
              />
              <TH>Status</TH>
              <SortHeader
                label="Due Date"
                sortKey="due"
                activeKey={sort.key}
                direction={sort.direction}
                onSort={(key) => setSort((s) => ({ key, direction: s.key === key && s.direction === "ascending" ? "descending" : "ascending" }))}
              />
            </tr>
          </THead>
          <TBody>
            <TR tone="critical">
              <TD className="font-mono text-mono">WO-102</TD>
              <TD>
                <StatusBadge kind="order" value="Delayed" />
              </TD>
              <TD className="font-mono text-mono">22 Dec, 12:30</TD>
            </TR>
            <TR tone="warning">
              <TD className="font-mono text-mono">WO-106</TD>
              <TD>
                <StatusBadge kind="order" value="Running" />
              </TD>
              <TD className="font-mono text-mono">22 Dec, 17:00</TD>
            </TR>
          </TBody>
        </Table>
        <Pagination page={page} pageSize={6} totalItems={8} itemLabel="work orders" onPageChange={setPage} />
      </section>

      <section aria-labelledby="overlays" className="flex flex-col gap-3">
        <SectionHeader id="overlays" title="Overlays and toast" />
        <div className="flex flex-wrap gap-3">
          <Button onClick={() => setDialog("modal")}>Open modal</Button>
          <Button onClick={() => setDialog("drawer")}>Open drawer</Button>
          <Button onClick={() => setDialog("confirm")}>Open confirmation</Button>
          <Button onClick={() => showToast({ tone: "success", title: "Delay reason saved", description: "WO-102 activity history updated." })}>
            Show toast
          </Button>
        </div>
      </section>

      <section aria-labelledby="states" className="flex flex-col gap-3">
        <SectionHeader id="states" title="System states" />
        <div className="grid gap-4 md:grid-cols-2">
          <LoadingState label="Loading work orders…" className="flex flex-col gap-2">
            <Skeleton className="h-6 w-1/2" />
            <Skeleton className="h-24" />
          </LoadingState>
          <EmptyState title="No work orders for this context" description="There are no orders for Plant A · Shift A on 20 Dec 2026." />
          <NoResults itemLabel="work orders" query="WO-999" onClear={() => undefined} />
          <ErrorState title="Data could not be loaded" description="The demo dataset failed validation." onRetry={() => undefined} />
        </div>
      </section>

      <Dialog
        open={dialog === "modal"}
        onClose={() => setDialog("none")}
        title="Update Work Order Status"
        description="Record status or revise delay reason"
        footer={
          <div className="grid grid-cols-1 gap-3 min-[360px]:grid-cols-2 md:flex md:justify-end">
            <Button onClick={() => setDialog("none")}>Cancel</Button>
            <Button variant="primary">Save Changes</Button>
          </div>
        }
      >
        <div className="flex flex-col gap-4">
          <FormField label="New Status" required>
            {(f) => (
              <Select {...f} defaultValue="Delayed">
                {ORDER_STATUSES.map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </Select>
            )}
          </FormField>
          <FormField label="Delay Reason" labelHint="(Required when Delayed)" required>
            {(f) => <Textarea {...f} defaultValue="Hydraulic press M04 fault" />}
          </FormField>
        </div>
      </Dialog>

      <Dialog
        open={dialog === "drawer"}
        onClose={() => setDialog("none")}
        placement="side"
        title="Hydraulic Press"
        description="Inspection view · No remote machine controls"
        eyebrow={
          <>
            <Badge tone="neutral" className="font-mono">M04</Badge>
            <StatusBadge kind="machine" value="Fault" />
          </>
        }
        footer={
          <div className="flex items-center justify-between gap-3">
            <span className="text-caption text-on-surface-secondary">Read-only inspection</span>
            <Button onClick={() => setDialog("none")}>Close</Button>
          </div>
        }
      >
        <Card tone="critical" padding="md">
          <p className="text-label">Hydraulic pressure fault; inspection required</p>
        </Card>
      </Dialog>

      <ConfirmationDialog
        open={dialog === "confirm"}
        title="Acknowledge Alert AL-001"
        description="Confirm supervisor review of operational exception"
        confirmLabel="Confirm Acknowledgement"
        onCancel={() => setDialog("none")}
        onConfirm={() => setDialog("none")}
      >
        <Card tone="warning" padding="md">
          <p className="text-body">
            <strong>Confirmation:</strong> Acknowledging records that the supervisor has seen this alert. It does <strong>not</strong> resolve the fault on M04.
          </p>
        </Card>
      </ConfirmationDialog>
    </div>
  );
}
