"use client"; // Error boundaries must be Client Components

import { ErrorState } from "@/components/feedback/states";
import "./globals.css";

// Last-resort boundary for failures in the root layout itself (for example, the demo
// dataset failing validation when the app starts). It replaces the whole document, so it
// renders its own <html> and <body>; route-level failures use app/(console)/error.tsx instead.
export default function GlobalError({ error, retry }: { error: Error & { digest?: string }; retry: () => void }) {
  return (
    <html lang="en-IN">
      <body className="min-h-dvh bg-background font-sans">
        <main className="mx-auto flex w-full max-w-3xl flex-col gap-4 px-4 py-8">
          <h1 className="text-page-title text-on-surface">ProdMon OS could not start</h1>
          <ErrorState
            title="The demo couldn't be loaded"
            description={
              <>
                {error.name === "SeedValidationError"
                  ? "The demo dataset failed validation, so no figures are shown rather than incorrect ones."
                  : "Something went wrong while starting the app."}{" "}
                Saved demo changes in this browser are not affected.
                {error.digest ? <span className="block font-mono text-mono">Reference: {error.digest}</span> : null}
              </>
            }
            onRetry={() => retry()}
          />
        </main>
      </body>
    </html>
  );
}
