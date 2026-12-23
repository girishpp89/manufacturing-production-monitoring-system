import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { LoadingState, Skeleton } from "@/components/feedback/states";
import { PageBody } from "@/components/layout/PageBody";
import { PageHeader } from "@/components/layout/PageHeader";
import { WorkOrderActions, WorkOrderDetailProvider } from "@/components/work-orders/WorkOrderDetailContext";
import { WorkOrderDetailView } from "@/components/work-orders/WorkOrderDetailView";
import { routes } from "@/lib/routes";
import { isSeedWorkOrderId, seed, seedWorkOrderIds } from "@/lib/seed";

// The local dataset is fixed, so every work-order detail page is prerendered at build time.
// With Cache Components, unknown IDs still reach this page at request time; notFound()
// renders the not-found UI for them. ID and product never change, so the title is static;
// status, progress and history render in the browser from the shared store (seed + edits).
// The page reads `params` at the top, outside Suspense, on purpose: an unknown ID must call
// notFound() before anything streams so it gets a real 404 status, and the header title
// needs the ID. That ties the page to its URL, so it can't share one App Shell prefetch
// across all work-order links. Opting out of instant-navigation validation records that
// choice (the 16 pages are still prerendered, so navigation only fetches a static page).
export const instant = false;

export function generateStaticParams() {
  return seedWorkOrderIds.map((id) => ({ id }));
}

export async function generateMetadata({ params }: PageProps<"/work-orders/[id]">): Promise<Metadata> {
  const { id } = await params;
  return { title: isSeedWorkOrderId(id) ? `Work Order ${id}` : "Work order not found" };
}

function DetailSkeleton() {
  return (
    <LoadingState label="Loading work order…" className="flex flex-col gap-6">
      <Skeleton className="h-5 w-72 max-w-full" />
      <Skeleton className="h-36 rounded-card" />
      <Skeleton className="h-40 rounded-card" />
      <div className="grid gap-6 lg:grid-cols-2 xl:grid-cols-3">
        <Skeleton className="h-72 rounded-card" />
        <Skeleton className="h-72 rounded-card" />
        <Skeleton className="h-72 rounded-card" />
      </div>
    </LoadingState>
  );
}

export default async function WorkOrderDetailPage({ params }: PageProps<"/work-orders/[id]">) {
  const { id } = await params;
  if (!isSeedWorkOrderId(id)) notFound();
  const product = seed.workOrders.find((order) => order.id === id)?.product ?? "";

  return (
    <WorkOrderDetailProvider orderId={id}>
      <PageHeader
        title={`${id} · ${product}`}
        back={{ href: routes.workOrders, label: "Back to Work Orders", restoreList: true }}
        showFilters={false}
        actions={<WorkOrderActions className="hidden md:flex" />}
      />
      <PageBody>
        <Suspense fallback={<DetailSkeleton />}>
          <WorkOrderDetailView />
        </Suspense>
      </PageBody>
    </WorkOrderDetailProvider>
  );
}
