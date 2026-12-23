import { LoadingState, Skeleton } from "@/components/feedback/states";

// Route-level loading fallback: stable, labelled skeleton sized like a page header + cards.
export default function Loading() {
  return (
    <LoadingState label="Loading page…" className="mx-auto flex w-full max-w-[100rem] flex-col gap-4 px-4 py-6 md:px-6 xl:px-8 xl:py-8">
      <Skeleton className="h-9 w-64 max-w-full" />
      <Skeleton className="h-5 w-96 max-w-full" />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }, (_, index) => (
          <Skeleton key={index} className="h-32 rounded-card" />
        ))}
      </div>
    </LoadingState>
  );
}
