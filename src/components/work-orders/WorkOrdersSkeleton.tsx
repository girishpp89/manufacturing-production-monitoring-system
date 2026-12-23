import { LoadingState, Skeleton } from "@/components/feedback/states";

/** Static placeholder while the list reads the URL filters (same footprint, no shimmer). */
export function WorkOrdersSkeleton() {
  return (
    <LoadingState label="Loading work orders…" className="flex flex-col gap-6">
      <div className="grid grid-cols-1 gap-4 min-[360px]:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }, (_, index) => (
          <Skeleton key={index} className="h-32 rounded-card" />
        ))}
      </div>
      <Skeleton className="h-36 rounded-card xl:h-28" />
      <Skeleton className="h-[32rem] rounded-card" />
    </LoadingState>
  );
}
