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
    <section aria-labelledby="page-title" className="space-y-4">
      <header>
        <h1 id="page-title" className="text-[28px] font-semibold leading-9 tracking-[-0.3px]">
          {title}
        </h1>
        <p className="text-sm text-slate-600">{description}</p>
      </header>
      {children}
      <p role="note" className="rounded-lg border border-dashed border-slate-400 bg-white p-4 text-sm text-slate-700">
        Route shell only. This screen is implemented in Phase {plannedPhase}.
      </p>
    </section>
  );
}
