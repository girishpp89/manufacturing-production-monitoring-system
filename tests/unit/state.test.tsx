import { act, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import seedJson from "../../data/Production_Monitoring_Mock_Data.json";
import { StorageNotice } from "@/components/feedback/StorageNotice";
import { AppDataProvider, useAppData } from "@/context/AppDataProvider";
import { DEFAULT_FILTERS } from "@/lib/filters";
import { loadSeed, seed, SeedValidationError } from "@/lib/seed";
import { createDataStore, NOTICES, STORAGE_KEY, type StorageLike } from "@/lib/store/data-store";
import { applyOverrides, EMPTY_OVERRIDES, parseStoredOverrides, serializeOverrides } from "@/lib/store/overrides";
import { validateDataset } from "@/lib/validate-dataset";
import type { WorkOrder } from "@/types/domain";
import { countUnacknowledgedAlerts } from "@/utils/alerts";
import { computeKpis } from "@/utils/kpi";
import { planStatusUpdate, statusOptions } from "@/utils/transitions";

const byId = (id: string): WorkOrder => seed.workOrders.find((o) => o.id === id)!;
const AT = "2026-12-22T18:00:00+05:30";

/** In-memory storage; `failWrites` simulates quota/denied writes. */
function memoryStorage(initial: Record<string, string> = {}, failWrites = false): StorageLike & { data: Record<string, string> } {
  const data = { ...initial };
  return {
    data,
    getItem: (key) => data[key] ?? null,
    setItem: (key, value) => {
      if (failWrites) throw new Error("QuotaExceededError");
      data[key] = value;
    },
    removeItem: (key) => {
      delete data[key];
    },
  };
}

describe("seed validation", () => {
  it("accepts the supplied JSON with the documented counts", () => {
    expect(seed.plants).toHaveLength(2);
    expect(seed.lines).toHaveLength(4);
    expect(seed.shifts).toHaveLength(2);
    expect(seed.machines).toHaveLength(6);
    expect(seed.machineSnapshots).toHaveLength(36);
    expect(seed.workOrders).toHaveLength(16);
    expect(seed.alerts).toHaveLength(4);
  });

  it("reports broken references, duplicates, enums and quantity errors", () => {
    const broken = structuredClone(seedJson) as typeof seedJson & Record<string, unknown>;
    broken.workOrders[0]!.lineId = "Z-L9";
    broken.workOrders[1]!.id = broken.workOrders[0]!.id;
    (broken.machineSnapshots[0] as { status: string }).status = "Exploded";
    broken.workOrders[2]!.rejectedUnits = 999;
    broken.alerts[0]!.referenceId = "M99";
    const result = validateDataset(broken);
    expect(result.ok).toBe(false);
    const issues = result.ok ? [] : result.issues.join("\n");
    expect(issues).toContain('unknown line "Z-L9"');
    expect(issues).toContain('duplicate id "WO-101"');
    expect(issues).toContain("expected one of Fault, Maintenance, Idle, Running");
    expect(issues).toContain("rejectedUnits exceeds completedUnits");
    expect(issues).toContain('unknown machine "M99"');
  });

  it("throws a descriptive error for unusable input", () => {
    expect(() => loadSeed(null)).toThrow(SeedValidationError);
    expect(() => loadSeed({ metadata: {} })).toThrow(/failed validation/);
  });
});

describe("status transitions", () => {
  it("offers only permitted moves and explains a blocked Complete", () => {
    expect(statusOptions(byId("WO-103")).map((o) => o.status)).toEqual(["Queued", "Running"]);
    expect(statusOptions(byId("WO-102")).map((o) => o.status)).toEqual(["Delayed", "Running"]);
    const running = statusOptions(byId("WO-101"));
    expect(running.map((o) => o.status)).toEqual(["Running", "Delayed", "Complete"]);
    expect(running.find((o) => o.status === "Complete")).toMatchObject({ allowed: false, unavailableReason: expect.stringContaining("100") });
    expect(statusOptions(byId("WO-104")).map((o) => o.status)).toEqual(["Complete"]);
  });

  it("rejects invalid transitions with actionable messages", () => {
    expect(planStatusUpdate(byId("WO-103"), { status: "Complete" }, AT)).toMatchObject({ ok: false, field: "status" });
    expect(planStatusUpdate(byId("WO-101"), { status: "Complete" }, AT)).toMatchObject({
      ok: false,
      message: expect.stringContaining("80 are recorded"),
    });
    expect(planStatusUpdate(byId("WO-104"), { status: "Running" }, AT)).toMatchObject({ ok: false, message: "Complete orders can't change status." });
  });

  it("requires a non-blank delay reason for Delayed", () => {
    expect(planStatusUpdate(byId("WO-101"), { status: "Delayed", reason: "   " }, AT)).toMatchObject({ ok: false, field: "reason" });
    expect(planStatusUpdate(byId("WO-102"), { status: "Delayed", reason: "" }, AT)).toMatchObject({ ok: false, field: "reason" });
    expect(planStatusUpdate(byId("WO-101"), { status: "Delayed", reason: "x".repeat(201) }, AT)).toMatchObject({ ok: false, field: "reason" });
  });

  it("treats unchanged saves as no-ops", () => {
    expect(planStatusUpdate(byId("WO-101"), { status: "Running" }, AT)).toEqual({ ok: true, kind: "no-op" });
    expect(planStatusUpdate(byId("WO-102"), { status: "Delayed", reason: "  Hydraulic press M04 fault " }, AT)).toEqual({ ok: true, kind: "no-op" });
  });

  it("edits a delay reason without changing status and keeps the previous reason", () => {
    const plan = planStatusUpdate(byId("WO-102"), { status: "Delayed", reason: "Awaiting hydraulic seal kit" }, AT);
    expect(plan).toMatchObject({
      ok: true,
      kind: "reason-edit",
      status: "Delayed",
      delayReason: "Awaiting hydraulic seal kit",
      entry: { action: "Delay reason updated", previousReason: "Hydraulic press M04 fault", actor: "Demo supervisor", timestamp: AT },
    });
  });

  it("leaving Delayed clears the active reason but records it", () => {
    const plan = planStatusUpdate(byId("WO-102"), { status: "Running", reason: "ignored" }, AT);
    expect(plan).toMatchObject({
      ok: true,
      kind: "status-change",
      status: "Running",
      delayReason: null,
      entry: { action: "Status changed: Delayed → Running", fromStatus: "Delayed", toStatus: "Running", previousReason: "Hydraulic press M04 fault" },
    });
    expect(plan.ok && "entry" in plan && plan.entry.reason).toBeFalsy();
  });
});

describe("data store", () => {
  it("applies a valid update, appends history, persists and leaves quantities alone", () => {
    const storage = memoryStorage();
    const store = createDataStore(seed, () => storage);
    const result = store.updateWorkOrderStatus("WO-102", { status: "Delayed", reason: "Awaiting hydraulic seal kit" });
    expect(result).toMatchObject({ ok: true, kind: "reason-edit", persisted: true });

    const updated = applyOverrides(seed, store.getSnapshot().overrides).workOrders.find((o) => o.id === "WO-102")!;
    const original = byId("WO-102");
    expect(updated.delayReason).toBe("Awaiting hydraulic seal kit");
    expect(updated.activityHistory).toHaveLength(original.activityHistory.length + 1);
    expect(updated.activityHistory.at(-1)?.timestamp).toBe("2026-12-22T18:00:00+05:30");
    expect([updated.completedUnits, updated.targetUnits, updated.rejectedUnits]).toEqual([original.completedUnits, original.targetUnits, original.rejectedUnits]);
    expect(updated.qualityChecks).toEqual(original.qualityChecks);
    expect(JSON.parse(storage.data[STORAGE_KEY]!).workOrders["WO-102"].delayReason).toBe("Awaiting hydraulic seal kit");
    // The seed object itself is never mutated.
    expect(byId("WO-102").delayReason).toBe("Hydraulic press M04 fault");
  });

  it("gives successive edits increasing simulated times and skips no-ops", () => {
    const store = createDataStore(seed, () => memoryStorage());
    store.updateWorkOrderStatus("WO-102", { status: "Running" });
    const second = store.updateWorkOrderStatus("WO-102", { status: "Delayed", reason: "Material shortage" });
    expect(second.ok && "entry" in second && second.entry.timestamp).toBe("2026-12-22T18:01:00+05:30");
    const before = store.getSnapshot().overrides;
    expect(store.updateWorkOrderStatus("WO-102", { status: "Delayed", reason: "Material shortage" })).toMatchObject({ kind: "no-op" });
    expect(store.getSnapshot().overrides).toBe(before);
  });

  it("status change updates derived counts (WO-103 Queued → Running: active 3 → 4)", () => {
    const store = createDataStore(seed, () => memoryStorage());
    store.updateWorkOrderStatus("WO-103", { status: "Running" });
    const dataset = applyOverrides(seed, store.getSnapshot().overrides);
    expect(computeKpis(seed, DEFAULT_FILTERS).activeOrders).toBe(3);
    expect(computeKpis(dataset, DEFAULT_FILTERS).activeOrders).toBe(4);
    expect(computeKpis(dataset, DEFAULT_FILTERS).production).toEqual(computeKpis(seed, DEFAULT_FILTERS).production);
  });

  it("returns validation errors without changing state", () => {
    const store = createDataStore(seed, () => memoryStorage());
    expect(store.updateWorkOrderStatus("WO-101", { status: "Complete" })).toMatchObject({ ok: false, field: "status" });
    expect(store.updateWorkOrderStatus("WO-999", { status: "Running" })).toMatchObject({ ok: false });
    expect(store.getSnapshot().overrides).toEqual(EMPTY_OVERRIDES);
  });

  it("acknowledges AL-001 once: count 3 → 2, M04 stays Fault, WO-102 stays Delayed", () => {
    const store = createDataStore(seed, () => memoryStorage());
    const first = store.acknowledgeAlert("AL-001");
    expect(first).toMatchObject({ ok: true, kind: "acknowledged", alert: { acknowledged: true, acknowledgedAt: AT, acknowledgedBy: "Demo supervisor" } });
    const dataset = applyOverrides(seed, store.getSnapshot().overrides);
    expect(countUnacknowledgedAlerts(dataset.alerts, DEFAULT_FILTERS)).toBe(2);
    expect(computeKpis(dataset, DEFAULT_FILTERS).machines.byStatus.Fault).toBe(1);
    expect(dataset.workOrders.find((o) => o.id === "WO-102")?.status).toBe("Delayed");

    const snapshot = store.getSnapshot();
    expect(store.acknowledgeAlert("AL-001")).toMatchObject({ ok: true, kind: "already-acknowledged" });
    expect(store.acknowledgeAlert("AL-003")).toMatchObject({ kind: "already-acknowledged", alert: { acknowledgedAt: "2026-12-22T08:10:00+05:30" } });
    expect(store.getSnapshot()).toBe(snapshot);
  });

  it("restores saved edits on reload (round trip)", () => {
    const storage = memoryStorage();
    const first = createDataStore(seed, () => storage);
    first.acknowledgeAlert("AL-001");
    first.updateWorkOrderStatus("WO-102", { status: "Delayed", reason: "Awaiting hydraulic seal kit" });
    const reloaded = createDataStore(seed, () => storage).getSnapshot();
    expect(reloaded).toMatchObject({ hydrated: true, storage: "ok", notice: null });
    expect(Object.keys(reloaded.overrides.workOrders)).toEqual(["WO-102"]);
    expect(Object.keys(reloaded.overrides.alerts)).toEqual(["AL-001"]);
  });

  it("keeps working without storage and says changes won't be kept", () => {
    const store = createDataStore(seed, () => null);
    expect(store.getSnapshot()).toMatchObject({ storage: "unavailable", notice: NOTICES.unavailable });
    expect(store.acknowledgeAlert("AL-001")).toMatchObject({ ok: true, persisted: false });
    expect(Object.keys(store.getSnapshot().overrides.alerts)).toEqual(["AL-001"]);
  });

  it("reports a failed write but keeps the change for this visit", () => {
    const store = createDataStore(seed, () => memoryStorage({}, true));
    expect(store.updateWorkOrderStatus("WO-103", { status: "Running" })).toMatchObject({ ok: true, persisted: false });
    expect(store.getSnapshot()).toMatchObject({ storage: "write-failed", notice: NOTICES.writeFailed });
  });

  it("falls back to the seed for malformed or mismatched stored data", () => {
    expect(createDataStore(seed, () => memoryStorage({ [STORAGE_KEY]: "{not json" })).getSnapshot()).toMatchObject({
      overrides: EMPTY_OVERRIDES,
      notice: NOTICES.malformed,
    });
    const otherVersion = JSON.stringify({ schemaVersion: 1, seedVersion: "0.9", workOrders: {}, alerts: {} });
    expect(createDataStore(seed, () => memoryStorage({ [STORAGE_KEY]: otherVersion })).getSnapshot().notice).toBe(NOTICES.versionMismatch);
  });

  it("drops stored entries with unknown IDs or rule violations and keeps the rest", () => {
    const text = JSON.stringify({
      schemaVersion: 1,
      seedVersion: seed.metadata.version,
      workOrders: {
        "WO-999": { status: "Running", delayReason: null, addedActivity: [] },
        "WO-101": { status: "Complete", delayReason: null, addedActivity: [] },
        "WO-103": { status: "Delayed", delayReason: null, addedActivity: [] },
        "WO-106": { status: "Delayed", delayReason: "Tooling change", addedActivity: [{ timestamp: AT, action: "x", actor: "Demo supervisor" }] },
      },
      alerts: { "AL-001": { acknowledgedAt: AT, acknowledgedBy: "Demo supervisor" }, "AL-404": { acknowledgedAt: AT, acknowledgedBy: "x" } },
    });
    const parsed = parseStoredOverrides(text, seed);
    expect(parsed.issue).toBe("dropped-entries");
    expect(Object.keys(parsed.overrides.workOrders)).toEqual(["WO-106"]);
    expect(Object.keys(parsed.overrides.alerts)).toEqual(["AL-001"]);
  });

  it("serialises with schema and seed versions", () => {
    expect(JSON.parse(serializeOverrides(EMPTY_OVERRIDES, "1.0"))).toEqual({ schemaVersion: 1, seedVersion: "1.0", workOrders: {}, alerts: {} });
  });

  it("reset restores the original demo data and clears storage", () => {
    const storage = memoryStorage();
    const store = createDataStore(seed, () => storage);
    store.acknowledgeAlert("AL-001");
    store.resetDemoData();
    expect(store.getSnapshot().overrides).toEqual(EMPTY_OVERRIDES);
    expect(storage.data[STORAGE_KEY]).toBeUndefined();
  });
});

describe("AppDataProvider", () => {
  function Probe() {
    const { dataset, acknowledgeAlert, hydrated } = useAppData();
    return (
      <div>
        <p>count {countUnacknowledgedAlerts(dataset.alerts, DEFAULT_FILTERS)}</p>
        <p>{hydrated ? "hydrated" : "server"}</p>
        <button onClick={() => acknowledgeAlert("AL-001")}>ack</button>
      </div>
    );
  }

  it("shares one store: an acknowledgement updates every consumer and localStorage", async () => {
    render(
      <AppDataProvider>
        <Probe />
      </AppDataProvider>,
    );
    expect(screen.getByText("count 3")).toBeInTheDocument();
    expect(screen.getByText("hydrated")).toBeInTheDocument();
    await act(async () => screen.getByRole("button", { name: "ack" }).click());
    expect(screen.getByText("count 2")).toBeInTheDocument();
    expect(JSON.parse(window.localStorage.getItem(STORAGE_KEY)!).alerts).toHaveProperty("AL-001");
  });

  it("restores persisted edits from localStorage", () => {
    window.localStorage.setItem(
      STORAGE_KEY,
      serializeOverrides({ workOrders: {}, alerts: { "AL-002": { acknowledgedAt: AT, acknowledgedBy: "Demo supervisor" } } }, seed.metadata.version),
    );
    render(
      <AppDataProvider>
        <Probe />
      </AppDataProvider>,
    );
    expect(screen.getByText("count 2")).toBeInTheDocument();
  });

  it("shows and dismisses the storage notice", async () => {
    render(
      <AppDataProvider storage={() => null}>
        <StorageNotice />
      </AppDataProvider>,
    );
    expect(screen.getByRole("status")).toHaveTextContent("Browser storage isn't available");
    await act(async () => screen.getByRole("button", { name: "Dismiss storage message" }).click());
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });
});
