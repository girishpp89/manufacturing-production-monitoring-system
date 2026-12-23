import type { Metadata } from "next";
import { RouteShell } from "@/components/layout/RouteShell";

export const metadata: Metadata = { title: "Production Dashboard" };

export default function DashboardPage() {
  return (
    <RouteShell
      shortTitle="Dashboard"
      title="Production Dashboard"
      description="Operational snapshot across manufacturing plants"
      plannedPhase={5}
    />
  );
}
