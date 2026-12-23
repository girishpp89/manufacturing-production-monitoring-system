import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { RouteShell } from "@/components/layout/RouteShell";
import { ButtonLink } from "@/components/ui/Button";
import { routes } from "@/lib/routes";
import { isSeedWorkOrderId, seedWorkOrderIds } from "@/lib/seed";

// The local dataset is fixed, so every work-order detail page is prerendered at build time.
// With Cache Components, unknown IDs still reach this page at request time; notFound()
// renders the not-found UI for them.
export function generateStaticParams() {
  return seedWorkOrderIds.map((id) => ({ id }));
}

export async function generateMetadata({ params }: PageProps<"/work-orders/[id]">): Promise<Metadata> {
  const { id } = await params;
  return { title: isSeedWorkOrderId(id) ? `Work Order ${id}` : "Work order not found" };
}

export default async function WorkOrderDetailPage({ params }: PageProps<"/work-orders/[id]">) {
  const { id } = await params;
  if (!isSeedWorkOrderId(id)) notFound();

  return (
    <RouteShell title={id} description="Work order details and status updates" plannedPhase={7}>
      <ButtonLink href={routes.workOrders} icon="arrowBack" className="self-start">
        Back to Work Orders
      </ButtonLink>
    </RouteShell>
  );
}
