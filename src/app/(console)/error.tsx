"use client"; // Error boundaries must be Client Components

import { ErrorState } from "@/components/feedback/states";

// Recoverable route error. `retry` re-renders the failed segment (Next.js 16.5 API).
export default function RouteError({ error, retry }: { error: Error & { digest?: string }; retry: () => void }) {
  return (
    <section aria-labelledby="error-title" className="mx-auto flex w-full max-w-[100rem] flex-col gap-4 px-4 py-6 md:px-6 xl:px-8 xl:py-8">
      <h1 id="error-title" className="text-page-title">
        This page could not be displayed
      </h1>
      <ErrorState
        title="Something went wrong while preparing this view"
        description={
          <>
            Your saved changes are not affected. Try again, or return to the dashboard.
            {error.digest ? <span className="block font-mono text-mono">Reference: {error.digest}</span> : null}
          </>
        }
        onRetry={() => retry()}
      />
    </section>
  );
}
