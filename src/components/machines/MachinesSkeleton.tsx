import { LoadingState, Skeleton } from "@/components/feedback/states";

/** Static placeholder while the machine list reads the URL filters (same footprint, no shimmer). */
export function MachinesSkeleton() {
  return (
    <LoadingState label="Loading machines…" className="flex flex-col gap-6">
      <div className="grid grid-cols-1 gap-4 min-[360px]:grid-cols-2 md:grid-cols-3 xl:grid-cols-5">
        {Array.from({ length: 5 }, (_, index) => (
          <Skeleton key={index} className="h-32 rounded-card" />
        ))}
      </div>
      <Skeleton className="h-20 rounded-card" />
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {Array.from({ length: 6 }, (_, index) => (
          <Skeleton key={index} className="h-52 rounded-card" />
        ))}
      </div>
    </LoadingState>
  );
}
