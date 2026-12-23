"use client";

import { createContext, useContext, useMemo, useState, type ReactNode } from "react";
import { Button } from "@/components/ui/Button";
import { useAppData } from "@/context/AppDataProvider";
import { cx } from "@/lib/cx";
import type { WorkOrder } from "@/types/domain";
import { WorkOrderStatusDialog, type StatusDialogMode } from "./WorkOrderStatusDialog";

interface DetailApi {
  order: WorkOrder | undefined;
  openDialog: (mode: StatusDialogMode) => void;
}

const DetailContext = createContext<DetailApi | null>(null);

function useDetail(): DetailApi {
  const api = useContext(DetailContext);
  if (!api) throw new Error("useDetail must be used inside <WorkOrderDetailProvider>");
  return api;
}

/**
 * Shares one Update Status / Edit Delay Reason dialog between the page header buttons, the
 * delay-reason card and the mobile action bar. The dialog is mounted only while open.
 */
export function WorkOrderDetailProvider({ orderId, children }: { orderId: string; children: ReactNode }) {
  const { dataset } = useAppData();
  const order = dataset.workOrders.find((o) => o.id === orderId);
  const [mode, setMode] = useState<StatusDialogMode | null>(null);
  const api = useMemo<DetailApi>(() => ({ order, openDialog: setMode }), [order]);

  return (
    <DetailContext.Provider value={api}>
      {children}
      {order && mode ? <WorkOrderStatusDialog order={order} mode={mode} onClose={() => setMode(null)} /> : null}
    </DetailContext.Provider>
  );
}

export function useWorkOrderDetail() {
  return useDetail();
}

/**
 * Edit Delay Reason (only while Delayed) and Update Status. A Complete order keeps the
 * button, disabled, with the reason as its description.
 */
export function WorkOrderActions({ className, stretch = false }: { className?: string; stretch?: boolean }) {
  const { order, openDialog } = useDetail();
  if (!order) return null;
  const complete = order.status === "Complete";
  const descriptionId = `wo-actions-note-${stretch ? "bar" : "header"}`;
  return (
    <div className={cx("flex items-center gap-2", stretch && "grid grid-cols-1 min-[360px]:grid-cols-2", className)}>
      {order.status === "Delayed" ? (
        <Button onClick={() => openDialog("reason")} className={stretch ? "w-full" : undefined}>
          Edit Delay Reason
        </Button>
      ) : null}
      <Button
        variant="primary"
        onClick={() => openDialog("status")}
        disabled={complete}
        aria-describedby={complete ? descriptionId : undefined}
        className={cx(stretch && "w-full", stretch && order.status !== "Delayed" && "min-[360px]:col-span-2")}
      >
        Update Status
      </Button>
      {complete ? (
        <span id={descriptionId} className="sr-only">
          Complete orders are final; the status can&apos;t be changed.
        </span>
      ) : null}
    </div>
  );
}
