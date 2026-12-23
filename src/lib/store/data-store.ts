// Client store for local demo edits, consumed with useSyncExternalStore.
// - Server render and hydration use the seed with no overrides (getServerSnapshot), so the
//   first client render matches the HTML; the saved overrides are read right after.
// - Every change is validated (utils/transitions), applied by entity ID, appended to the
//   activity history and written to localStorage. If storage is unavailable or a write
//   fails, the change still applies for this visit and the snapshot carries a notice.
// - Edits use a deterministic simulated time (see mutationTime), never the computer clock.
import type { Alert, Dataset, WorkOrder } from "@/types/domain";
import { contextReference } from "@/utils/kpi";
import { offsetOf, simulatedTime, toEpoch } from "@/utils/time";
import { DEMO_ACTOR, planStatusUpdate, type StatusUpdateInput } from "@/utils/transitions";
import type { ActivityEntry } from "@/types/domain";
import { applyOverrides, EMPTY_OVERRIDES, parseStoredOverrides, serializeOverrides, type Overrides, type ParseIssue } from "./overrides";

export const STORAGE_KEY = "prodmon-os:demo-overrides";

export type StorageState = "pending" | "ok" | "unavailable" | "write-failed";

export interface StoreSnapshot {
  overrides: Overrides;
  /** False on the server and during hydration (seed only). */
  hydrated: boolean;
  storage: StorageState;
  /** Message for the user about storage problems, or null. */
  notice: string | null;
}

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

/** localStorage if it can actually be written (blocked storage throws on access). */
export function browserStorage(): StorageLike | null {
  try {
    const storage = window.localStorage;
    const probe = "prodmon-os:probe";
    storage.setItem(probe, "1");
    storage.removeItem(probe);
    return storage;
  } catch {
    return null;
  }
}

export const NOTICES = {
  unavailable: "Browser storage isn't available, so demo changes will be lost when you reload or leave this page.",
  writeFailed: "Your change was applied, but it couldn't be saved in this browser. It will be lost on reload.",
  malformed: "Saved demo changes couldn't be read, so the original demo data is shown.",
  versionMismatch: "Saved demo changes were made for a different version of the demo data, so the original data is shown.",
  droppedEntries: "Some saved demo changes were invalid and were skipped. The rest were restored.",
} as const;

const parseNotice: Record<ParseIssue, string> = {
  malformed: NOTICES.malformed,
  "version-mismatch": NOTICES.versionMismatch,
  "dropped-entries": NOTICES.droppedEntries,
};

export type UpdateStatusResult =
  | { ok: true; kind: "no-op"; order: WorkOrder }
  | { ok: true; kind: "status-change" | "reason-edit"; order: WorkOrder; entry: ActivityEntry; persisted: boolean }
  | { ok: false; field: "status" | "reason"; message: string };

export type AcknowledgeResult =
  | { ok: true; kind: "acknowledged"; alert: Alert; persisted: boolean }
  | { ok: true; kind: "already-acknowledged"; alert: Alert }
  | { ok: false; message: string };

const SERVER_SNAPSHOT: StoreSnapshot = Object.freeze({ overrides: EMPTY_OVERRIDES, hydrated: false, storage: "pending", notice: null });

/**
 * Simulated time for a change: the reference time of the record's date (latest snapshot,
 * all shifts — 18:00 on 22 Dec), or one minute after the record's latest event if later.
 * Repeated edits therefore get 18:00, 18:01, 18:02… and history stays in order.
 */
function mutationTime(dataset: Dataset, date: string, eventTimes: readonly string[]): string {
  const reference = contextReference(dataset, { date, shiftId: null });
  return simulatedTime(eventTimes.map(toEpoch), reference.epoch, offsetOf(dataset.metadata.defaultReferenceAt));
}

export function createDataStore(seed: Dataset, getStorage: () => StorageLike | null = browserStorage) {
  let snapshot: StoreSnapshot = SERVER_SNAPSHOT;
  let storage: StorageLike | null = null;
  let loaded = false;
  const listeners = new Set<() => void>();

  const emit = () => listeners.forEach((listener) => listener());

  function readStored(): StoreSnapshot {
    if (!storage) return { overrides: EMPTY_OVERRIDES, hydrated: true, storage: "unavailable", notice: NOTICES.unavailable };
    let text: string | null;
    try {
      text = storage.getItem(STORAGE_KEY);
    } catch {
      return { overrides: EMPTY_OVERRIDES, hydrated: true, storage: "unavailable", notice: NOTICES.unavailable };
    }
    const parsed = parseStoredOverrides(text, seed);
    return { overrides: parsed.overrides, hydrated: true, storage: "ok", notice: parsed.issue ? parseNotice[parsed.issue] : null };
  }

  /** Lazily reads storage once, on the first client snapshot or action. */
  function load() {
    if (loaded) return;
    loaded = true;
    storage = getStorage();
    snapshot = readStored();
  }

  function commit(next: Overrides): boolean {
    let persisted = false;
    let state: StorageState = "unavailable";
    let notice = snapshot.notice;
    if (storage) {
      try {
        storage.setItem(STORAGE_KEY, serializeOverrides(next, seed.metadata.version));
        persisted = true;
        state = "ok";
        if (notice === NOTICES.writeFailed) notice = null;
      } catch {
        state = "write-failed";
        notice = NOTICES.writeFailed;
      }
    }
    snapshot = { ...snapshot, overrides: next, storage: state, notice };
    emit();
    return persisted;
  }

  function currentDataset(): Dataset {
    load();
    return applyOverrides(seed, snapshot.overrides);
  }

  const onStorageEvent = (event: StorageEvent) => {
    // Another tab changed the demo data: follow it.
    if (event.key !== STORAGE_KEY && event.key !== null) return;
    snapshot = readStored();
    emit();
  };

  return {
    subscribe(listener: () => void) {
      listeners.add(listener);
      if (listeners.size === 1 && typeof window !== "undefined") window.addEventListener("storage", onStorageEvent);
      return () => {
        listeners.delete(listener);
        if (listeners.size === 0 && typeof window !== "undefined") window.removeEventListener("storage", onStorageEvent);
      };
    },
    getSnapshot(): StoreSnapshot {
      load();
      return snapshot;
    },
    getServerSnapshot(): StoreSnapshot {
      return SERVER_SNAPSHOT;
    },

    updateWorkOrderStatus(orderId: string, input: StatusUpdateInput): UpdateStatusResult {
      const dataset = currentDataset();
      const order = dataset.workOrders.find((o) => o.id === orderId);
      if (!order) return { ok: false, field: "status", message: `Work order ${orderId} doesn't exist in the demo data.` };
      const at = mutationTime(dataset, order.productionDate, order.activityHistory.map((entry) => entry.timestamp));
      const plan = planStatusUpdate(order, input, at);
      if (!plan.ok) return plan;
      if (plan.kind === "no-op") return { ok: true, kind: "no-op", order };

      const previous = snapshot.overrides.workOrders[orderId];
      const persisted = commit({
        ...snapshot.overrides,
        workOrders: {
          ...snapshot.overrides.workOrders,
          [orderId]: { status: plan.status, delayReason: plan.delayReason, addedActivity: [...(previous?.addedActivity ?? []), plan.entry] },
        },
      });
      const updated = applyOverrides(seed, snapshot.overrides).workOrders.find((o) => o.id === orderId)!;
      return { ok: true, kind: plan.kind, order: updated, entry: plan.entry, persisted };
    },

    acknowledgeAlert(alertId: string): AcknowledgeResult {
      const dataset = currentDataset();
      const alert = dataset.alerts.find((a) => a.id === alertId);
      if (!alert) return { ok: false, message: `Alert ${alertId} doesn't exist in the demo data.` };
      if (alert.acknowledged) return { ok: true, kind: "already-acknowledged", alert };

      const acknowledgedAt = mutationTime(dataset, alert.date, [alert.timestamp]);
      const persisted = commit({
        ...snapshot.overrides,
        alerts: { ...snapshot.overrides.alerts, [alertId]: { acknowledgedAt, acknowledgedBy: DEMO_ACTOR } },
      });
      const updated = applyOverrides(seed, snapshot.overrides).alerts.find((a) => a.id === alertId)!;
      return { ok: true, kind: "acknowledged", alert: updated, persisted };
    },

    /** Restores the original demo data (UI must confirm first). */
    resetDemoData(): void {
      load();
      if (storage) {
        try {
          storage.removeItem(STORAGE_KEY);
        } catch {
          // Nothing saved could be removed; the in-memory reset below still applies.
        }
      }
      snapshot = { ...snapshot, overrides: EMPTY_OVERRIDES, notice: storage ? null : NOTICES.unavailable };
      emit();
    },

    dismissNotice(): void {
      snapshot = { ...snapshot, notice: null };
      emit();
    },
  };
}

export type DataStore = ReturnType<typeof createDataStore>;
