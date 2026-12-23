// Work-order status rules (CLAUDE.md §9.4). Pure: validation and the activity entry are
// computed here; the store applies them. Quantities are never changed by a status update.
import type { ActivityEntry, WorkOrder } from "@/types/domain";
import type { OrderStatus } from "@/types/status";

export const DEMO_ACTOR = "Demo supervisor";
export const DELAY_REASON_MAX_LENGTH = 200;

/** Allowed next statuses. Complete is terminal; Running → Complete also needs the target met. */
const NEXT: Record<OrderStatus, readonly OrderStatus[]> = {
  Queued: ["Running"],
  Running: ["Delayed", "Complete"],
  Delayed: ["Running"],
  Complete: [],
};

export interface StatusOption {
  status: OrderStatus;
  /** Current status (keeps Delayed selectable for reason edits). */
  current: boolean;
  allowed: boolean;
  /** Why a listed option cannot be chosen (shown to the user). */
  unavailableReason?: string;
}

/** Options for the Update Status dialog: the current status plus each permitted transition. */
export function statusOptions(order: WorkOrder): StatusOption[] {
  const options: StatusOption[] = [{ status: order.status, current: true, allowed: true }];
  for (const status of NEXT[order.status]) {
    const blocked = status === "Complete" && order.completedUnits < order.targetUnits;
    options.push({
      status,
      current: false,
      allowed: !blocked,
      ...(blocked ? { unavailableReason: `Needs ${order.targetUnits} completed units (${order.completedUnits} recorded).` } : {}),
    });
  }
  return options;
}

export interface StatusUpdateInput {
  status: OrderStatus;
  /** Delay reason; required (non-blank) when the result is Delayed, ignored otherwise. */
  reason?: string;
}

export type StatusUpdatePlan =
  | { ok: true; kind: "no-op" }
  | {
      ok: true;
      kind: "status-change" | "reason-edit";
      status: OrderStatus;
      delayReason: string | null;
      entry: ActivityEntry;
    }
  | { ok: false; field: "status" | "reason"; message: string };

/**
 * Validates an update and describes its effect, including the activity entry.
 *  - Queued → Running; Running → Delayed; Delayed → Running; Running → Complete (target met).
 *  - Delayed → Delayed with a different reason edits the reason only.
 *  - Leaving Delayed clears the active reason; the previous reason stays in the history.
 *  - Saving with nothing changed is a no-op (no duplicate activity).
 */
export function planStatusUpdate(order: WorkOrder, input: StatusUpdateInput, timestamp: string, actor = DEMO_ACTOR): StatusUpdatePlan {
  const reason = (input.reason ?? "").trim();
  const from = order.status;
  const to = input.status;

  if (from === "Complete" && to !== "Complete") {
    return { ok: false, field: "status", message: "Complete orders can't change status." };
  }
  if (to !== from && !NEXT[from].includes(to)) {
    return { ok: false, field: "status", message: `${from} orders can't move to ${to}. Allowed: ${NEXT[from].join(", ") || "none"}.` };
  }
  if (to === "Complete" && to !== from && order.completedUnits < order.targetUnits) {
    return {
      ok: false,
      field: "status",
      message: `Complete needs ${order.targetUnits} completed units; ${order.completedUnits} are recorded. Choose another status.`,
    };
  }
  if (to === "Delayed") {
    if (reason === "") return { ok: false, field: "reason", message: "Enter a delay reason (required for Delayed)." };
    if (reason.length > DELAY_REASON_MAX_LENGTH) {
      return { ok: false, field: "reason", message: `Keep the delay reason under ${DELAY_REASON_MAX_LENGTH} characters.` };
    }
  }

  if (to === from) {
    if (to !== "Delayed" || reason === (order.delayReason ?? "")) return { ok: true, kind: "no-op" };
    const entry: ActivityEntry = { timestamp, action: "Delay reason updated", actor, reason };
    if (order.delayReason) entry.previousReason = order.delayReason;
    return { ok: true, kind: "reason-edit", status: to, delayReason: reason, entry };
  }

  const entry: ActivityEntry = { timestamp, action: `Status changed: ${from} → ${to}`, actor, fromStatus: from, toStatus: to };
  if (to === "Delayed") entry.reason = reason;
  if (from === "Delayed" && order.delayReason) entry.previousReason = order.delayReason;
  return { ok: true, kind: "status-change", status: to, delayReason: to === "Delayed" ? reason : null, entry };
}
