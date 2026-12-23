import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import NotFound from "@/app/not-found";
import { isNavItemActive, primaryNav, routes } from "@/lib/routes";
import { isSeedWorkOrderId, seedWorkOrderIds } from "@/lib/seed";

describe("route definitions", () => {
  it("uses the IA navigation labels in order", () => {
    expect(primaryNav.map((item) => item.label)).toEqual(["Dashboard", "Machines", "Work Orders", "Alerts"]);
  });

  it("builds encoded work-order detail paths", () => {
    expect(routes.workOrder("WO-102")).toBe("/work-orders/WO-102");
    expect(routes.workOrder("a b")).toBe("/work-orders/a%20b");
  });

  it("matches the dashboard exactly and other sections by prefix", () => {
    const [dashboard, , workOrders] = primaryNav;
    expect(dashboard && isNavItemActive(dashboard, "/")).toBe(true);
    expect(dashboard && isNavItemActive(dashboard, "/alerts")).toBe(false);
    expect(workOrders && isNavItemActive(workOrders, "/work-orders/WO-102")).toBe(true);
    expect(workOrders && isNavItemActive(workOrders, "/work-orders-archive")).toBe(false);
  });
});

describe("seed work-order IDs", () => {
  it("reads all 16 unique work orders from the unchanged JSON", () => {
    expect(seedWorkOrderIds).toHaveLength(16);
    expect(new Set(seedWorkOrderIds).size).toBe(16);
  });

  it("recognises real IDs and rejects unknown ones", () => {
    expect(isSeedWorkOrderId("WO-102")).toBe(true);
    expect(isSeedWorkOrderId("WO-999")).toBe(false);
  });
});

describe("NotFound", () => {
  it("renders one heading and recovery links", () => {
    render(<NotFound />);
    expect(screen.getByRole("heading", { level: 1, name: "Page or record not found" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Go to Dashboard" })).toHaveAttribute("href", "/");
    expect(screen.getByRole("link", { name: "View all work orders" })).toHaveAttribute("href", "/work-orders");
  });
});
