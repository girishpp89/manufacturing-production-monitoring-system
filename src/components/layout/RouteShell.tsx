// Phase 1 route shell: real page heading and an honest status note.
// Each screen replaces its shell with the implemented UI in the phase named.

interface RouteShellProps {
  title: string;
  description: string;
  plannedPhase: number;
  children?: React.ReactNode;
}

export function RouteShell({ title, description, plannedPhase, children }: RouteShellProps) {
  return (
    <section aria-labelledby="page-title" className="flex flex-col gap-4">
      <header>
        <h1 id="page-title" className="text-page-title">
          {title}
        </h1>
        <p className="text-body text-on-surface-secondary">{description}</p>
      </header>
      {children}
      <p role="note" className="rounded-btn border border-dashed border-border-input bg-surface p-4 text-body text-on-surface-secondary">
        Route shell only. This screen is implemented in Phase {plannedPhase}.
      </p>
    </section>
  );
}
