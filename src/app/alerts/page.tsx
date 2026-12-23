import type { Metadata } from "next";
import { RouteShell } from "@/components/layout/RouteShell";

export const metadata: Metadata = { title: "Alerts & Exceptions" };

export default function AlertsPage() {
  return (
    <RouteShell
      title="Alerts & Exceptions"
      description="Prioritize machine faults and overdue work orders"
      plannedPhase={8}
    />
  );
}
