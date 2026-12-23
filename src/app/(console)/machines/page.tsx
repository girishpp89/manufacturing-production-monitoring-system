import type { Metadata } from "next";
import { Suspense } from "react";
import { PageBody } from "@/components/layout/PageBody";
import { PageHeader } from "@/components/layout/PageHeader";
import { MachinesSkeleton } from "@/components/machines/MachinesSkeleton";
import { MachinesView } from "@/components/machines/MachinesView";

export const metadata: Metadata = { title: "Machine Overview" };

// Static header and skeleton; the list renders in the browser because it depends on the URL
// filters and locally saved demo state.
export default function MachinesPage() {
  return (
    <>
      <PageHeader title="Machine Overview" shortTitle="Machines" description="Read-only equipment monitoring across Plant A and Plant B" />
      <PageBody>
        <Suspense fallback={<MachinesSkeleton />}>
          <MachinesView />
        </Suspense>
      </PageBody>
    </>
  );
}
