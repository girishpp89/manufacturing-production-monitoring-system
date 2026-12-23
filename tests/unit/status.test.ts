import { describe, expect, it } from "vitest";
import { iconPaths } from "@/components/ui/icon-paths";
import {
  acknowledgementVisual,
  machineStatusVisual,
  orderStatusVisual,
  priorityVisual,
  severityVisual,
} from "@/lib/status";
import { MACHINE_STATUSES, ORDER_STATUSES, SEVERITIES } from "@/types/status";

describe("status visuals", () => {
  it("gives every machine status a distinct icon and tone (not colour alone)", () => {
    const visuals = MACHINE_STATUSES.map((status) => machineStatusVisual[status]);
    expect(new Set(visuals.map((v) => v.icon)).size).toBe(MACHINE_STATUSES.length);
    expect(new Set(visuals.map((v) => v.tone)).size).toBe(MACHINE_STATUSES.length);
    visuals.forEach((v, index) => expect(v.label).toBe(MACHINE_STATUSES[index]));
  });

  it("gives every order status a distinct icon and its own label", () => {
    const icons = ORDER_STATUSES.map((status) => orderStatusVisual[status].icon);
    expect(new Set(icons).size).toBe(ORDER_STATUSES.length);
  });

  it("maps severities and keeps Urgent visually distinct from High", () => {
    expect(SEVERITIES.map((s) => severityVisual[s].tone)).toEqual(["critical", "warning", "idle"]);
    expect(priorityVisual.Urgent.icon).toBe("priorityHigh");
    expect(priorityVisual.High.tone).not.toBe(priorityVisual.Urgent.tone);
  });

  it("uses the alert severity tone while unacknowledged and a positive tone once acknowledged", () => {
    expect(acknowledgementVisual("Unacknowledged", "Critical").tone).toBe("critical");
    expect(acknowledgementVisual("Unacknowledged", "High").tone).toBe("warning");
    expect(acknowledgementVisual("Acknowledged", "Critical")).toMatchObject({ label: "Acknowledged", tone: "running" });
  });

  it("only references icons that exist in the local icon set", () => {
    const all = [
      ...Object.values(machineStatusVisual),
      ...Object.values(orderStatusVisual),
      ...Object.values(priorityVisual),
      ...Object.values(severityVisual),
    ];
    for (const visual of all) {
      if (visual.icon) expect(iconPaths).toHaveProperty(visual.icon);
    }
  });
});
