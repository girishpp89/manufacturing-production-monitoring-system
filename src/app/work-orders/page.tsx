import type { Metadata } from "next";
import { RouteShell } from "@/components/layout/RouteShell";

export const metadata: Metadata = { title: "Work Order Management" };

export default function WorkOrdersPage() {
  return (
    <RouteShell
      shortTitle="Work Orders"
      title="Work Order Management"
      description="Track production progress, priorities, delays, and due dates"
      plannedPhase={7}
    />
  );
}
