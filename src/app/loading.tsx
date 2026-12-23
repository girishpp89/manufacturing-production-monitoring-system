// Route-level loading fallback: a stable, labelled skeleton (no spinner animation).
// The shared Skeleton component replaces this markup in Phase 2.
export default function Loading() {
  return (
    <div role="status" aria-live="polite" className="space-y-4">
      <span className="sr-only">Loading page…</span>
      <div aria-hidden="true" className="h-9 w-64 max-w-full rounded-lg bg-slate-200" />
      <div aria-hidden="true" className="h-5 w-96 max-w-full rounded-lg bg-slate-200" />
      <div aria-hidden="true" className="h-40 w-full rounded-xl bg-slate-200" />
    </div>
  );
}
