"use client"; // Error boundaries must be Client Components

// Recoverable route error. `retry` re-renders the failed segment (Next.js 16.5 API).
// Styled with the shared ErrorState component in Phase 2.
export default function RouteError({ error, retry }: { error: Error & { digest?: string }; retry: () => void }) {
  return (
    <section role="alert" aria-labelledby="error-title" className="space-y-3 rounded-xl border border-red-200 bg-red-50 p-6">
      <h1 id="error-title" className="text-xl font-semibold text-red-800">
        This page could not be displayed
      </h1>
      <p className="text-sm text-slate-700">
        Something went wrong while preparing this view. Your saved changes are not affected.
        {error.digest ? <span className="block font-mono text-xs">Reference: {error.digest}</span> : null}
      </p>
      <button
        type="button"
        onClick={() => retry()}
        className="inline-flex min-h-11 items-center rounded-lg bg-primary px-4 text-sm font-medium text-white hover:bg-[#115E59] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
      >
        Try again
      </button>
    </section>
  );
}
