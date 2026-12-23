import type { Metadata } from "next";
import { Suspense } from "react";
import { DashboardSkeleton } from "@/components/dashboard/DashboardSkeleton";
import { DashboardView } from "@/components/dashboard/DashboardView";
import { PageBody } from "@/components/layout/PageBody";
import { PageHeader } from "@/components/layout/PageHeader";

export const metadata: Metadata = { title: "Production Dashboard" };

// The header and skeleton are static; the dashboard itself renders in the browser because
// it depends on the URL filters and locally saved demo edits.
export default function DashboardPage() {
  return (
    <>
      <PageHeader title="Production Dashboard" shortTitle="Dashboard" description="Operational snapshot across manufacturing plants" />
      <PageBody>
        <Suspense fallback={<DashboardSkeleton />}>
          <DashboardView />
        </Suspense>
      </PageBody>
    </>
  );
}
