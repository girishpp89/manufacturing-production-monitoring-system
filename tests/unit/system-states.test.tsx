import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useRef, useState } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import RouteError from "@/app/(console)/error";
import GlobalError from "@/app/global-error";
import { Dialog } from "@/components/ui/Dialog";
import { loadSeed, SeedValidationError } from "@/lib/seed";

afterEach(() => vi.restoreAllMocks());

/** An opener that is replaced once the dialog's action succeeds (like Acknowledge → Acknowledged). */
function ReplacedOpener({ withFallback }: { withFallback: boolean }) {
  const [open, setOpen] = useState(false);
  const [done, setDone] = useState(false);
  const fallback = useRef<HTMLButtonElement>(null);
  return (
    <main id="main-content" tabIndex={-1}>
      <button ref={fallback}>View Details</button>
      {done ? (
        <button disabled>Acknowledged</button>
      ) : (
        <button onClick={() => setOpen(true)}>Acknowledge</button>
      )}
      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        title="Acknowledge?"
        returnFocusRef={withFallback ? fallback : undefined}
        footer={
          <button
            onClick={() => {
              setDone(true);
              setOpen(false);
            }}
          >
            Confirm
          </button>
        }
      >
        Summary
      </Dialog>
    </main>
  );
}

describe("focus after a dialog whose opener was replaced", () => {
  it("goes to the caller's fallback", async () => {
    const user = userEvent.setup();
    render(<ReplacedOpener withFallback />);
    await user.click(screen.getByRole("button", { name: "Acknowledge" }));
    await user.click(screen.getByRole("button", { name: "Confirm" }));
    expect(screen.getByRole("button", { name: "View Details" })).toHaveFocus();
  });

  it("goes to the main content when there is no fallback, never to <body>", async () => {
    const user = userEvent.setup();
    render(<ReplacedOpener withFallback={false} />);
    await user.click(screen.getByRole("button", { name: "Acknowledge" }));
    await user.click(screen.getByRole("button", { name: "Confirm" }));
    expect(screen.getByRole("main")).toHaveFocus();
  });
});

describe("error boundaries", () => {
  it("route error: explains, keeps saved changes, and Retry re-runs the segment", async () => {
    const retry = vi.fn();
    render(<RouteError error={Object.assign(new Error("boom"), { digest: "abc123" })} retry={retry} />);
    expect(screen.getByRole("heading", { level: 1, name: "This page could not be displayed" })).toBeInTheDocument();
    expect(screen.getByText("Reference: abc123")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: /Try again|Retry/ }));
    expect(retry).toHaveBeenCalledTimes(1);
  });

  it("root error: names an invalid dataset instead of showing wrong figures, and Retry works", async () => {
    // The boundary renders its own <html>/<body>; jsdom warns about nesting inside a test container.
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    let error: Error | null = null;
    try {
      loadSeed({ metadata: {} });
    } catch (cause) {
      error = cause as Error;
    }
    expect(error).toBeInstanceOf(SeedValidationError);
    const retry = vi.fn();
    render(<GlobalError error={error!} retry={retry} />);
    expect(screen.getByText(/The demo dataset failed validation, so no figures are shown/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: /Try again|Retry/ }));
    expect(retry).toHaveBeenCalledTimes(1);
  });
});
