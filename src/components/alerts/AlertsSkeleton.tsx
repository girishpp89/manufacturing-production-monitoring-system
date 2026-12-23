import { LoadingState, Skeleton } from "@/components/feedback/states";

/** Static placeholder while the alert list reads the URL filters (same footprint, no shimmer). */
export function AlertsSkeleton() {
  return (
    <LoadingState label="Loading alerts…" className="flex flex-col gap-6">
      <Skeleton className="h-28 rounded-card" />
      <Skeleton className="h-7 w-40" />
      <div className="grid gap-3 md:grid-cols-2 min-[90rem]:grid-cols-1">
        {Array.from({ length: 4 }, (_, index) => (
          <Skeleton key={index} className="h-36 rounded-card min-[90rem]:h-16" />
        ))}
      </div>
    </LoadingState>
  );
}
