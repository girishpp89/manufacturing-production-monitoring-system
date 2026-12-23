import type { Metadata } from "next";
import { Suspense } from "react";
import { AlertsSkeleton } from "@/components/alerts/AlertsSkeleton";
import { AlertsView } from "@/components/alerts/AlertsView";
import { PageBody } from "@/components/layout/PageBody";
import { PageHeader } from "@/components/layout/PageHeader";

export const metadata: Metadata = { title: "Alerts & Exceptions" };

// Static header and skeleton; the list renders in the browser because it depends on the URL
// filters and locally saved acknowledgements.
export default function AlertsPage() {
  return (
    <>
      <PageHeader title="Alerts & Exceptions" shortTitle="Alerts" description="Prioritize machine faults and overdue work orders" />
      <PageBody>
        <Suspense fallback={<AlertsSkeleton />}>
          <AlertsView />
        </Suspense>
      </PageBody>
    </>
  );
}
