import type { Metadata } from "next";
import { Suspense } from "react";
import { PageBody } from "@/components/layout/PageBody";
import { PageHeader } from "@/components/layout/PageHeader";
import { WorkOrdersSkeleton } from "@/components/work-orders/WorkOrdersSkeleton";
import { WorkOrdersView } from "@/components/work-orders/WorkOrdersView";

export const metadata: Metadata = { title: "Work Order Management" };

// Static header and skeleton; the list renders in the browser because it depends on the URL
// filters and locally saved demo edits.
export default function WorkOrdersPage() {
  return (
    <>
      <PageHeader title="Work Order Management" shortTitle="Work Orders" description="Track production progress, priorities, delays, and due dates" />
      <PageBody>
        <Suspense fallback={<WorkOrdersSkeleton />}>
          <WorkOrdersView />
        </Suspense>
      </PageBody>
    </>
  );
}
