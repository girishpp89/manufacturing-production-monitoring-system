import type { Metadata } from "next";
import { RouteShell } from "@/components/layout/RouteShell";

export const metadata: Metadata = { title: "Machine Overview" };

export default function MachinesPage() {
  return (
    <RouteShell
      shortTitle="Machines"
      title="Machine Overview"
      description="Read-only equipment monitoring across Plant A and Plant B"
      plannedPhase={6}
    />
  );
}
