// Route shell for screens not built yet: the real page header (title, global filters,
// alert bell) plus an honest status note. Each screen replaces it in the phase named.
import type { ReactNode } from "react";
import { PageBody } from "./PageBody";
import { PageHeader, type PageHeaderProps } from "./PageHeader";

interface RouteShellProps extends PageHeaderProps {
  plannedPhase: number;
  children?: ReactNode;
}

export function RouteShell({ plannedPhase, children, ...header }: RouteShellProps) {
  return (
    <>
      <PageHeader {...header} />
      <PageBody>
        {children}
        <p
          role="note"
          className="rounded-btn border border-dashed border-border-input bg-surface p-4 text-body text-on-surface-secondary"
        >
          Route shell only. This screen&apos;s content is implemented in Phase {plannedPhase}.
        </p>
      </PageBody>
    </>
  );
}
