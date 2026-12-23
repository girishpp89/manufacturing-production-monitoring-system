import { LoadingState, Skeleton } from "@/components/feedback/states";

/** Static-shell placeholder while the dashboard reads the URL filters (no layout jump). */
export function DashboardSkeleton() {
  return (
    <LoadingState label="Loading dashboard…" className="flex flex-col gap-6">
      <Skeleton className="h-7 w-80 max-w-full" />
      <div className="grid grid-cols-1 gap-4 min-[360px]:grid-cols-2 md:grid-cols-3 xl:grid-cols-4">
        {Array.from({ length: 8 }, (_, index) => (
          <Skeleton key={index} className="h-32 rounded-card" />
        ))}
      </div>
      <div className="grid gap-6 min-[90rem]:grid-cols-12">
        <Skeleton className="h-80 rounded-card min-[90rem]:col-span-7" />
        <Skeleton className="h-80 rounded-card min-[90rem]:col-span-5" />
      </div>
      <Skeleton className="h-96 rounded-card" />
    </LoadingState>
  );
}
