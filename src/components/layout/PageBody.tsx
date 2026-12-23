import type { ReactNode } from "react";
import { cx } from "@/lib/cx";

/** Standard page content container below the PageHeader (same max width and gutters). */
export function PageBody({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={cx("mx-auto flex w-full max-w-[100rem] min-w-0 flex-col gap-6 px-4 py-6 md:px-6 xl:px-8 xl:py-8", className)}>
      {children}
    </div>
  );
}
