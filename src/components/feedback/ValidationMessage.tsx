import type { ReactNode } from "react";
import { Icon } from "@/components/ui/Icon";

/** Inline field error. Linked to its control via aria-describedby (see FormField). */
export function ValidationMessage({ id, children }: { id: string; children: ReactNode }) {
  return (
    <p id={id} className="flex items-start gap-1.5 text-caption font-medium text-critical">
      <Icon name="error" size={16} className="mt-px" />
      <span>{children}</span>
    </p>
  );
}
