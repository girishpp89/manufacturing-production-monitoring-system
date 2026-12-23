import { Icon } from "@/components/ui/Icon";
import { cx } from "@/lib/cx";

/** The teal "factory" logo tile used in the sidebar, rail and mobile header. Decorative. */
export function BrandMark({ className }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cx("inline-flex size-10 shrink-0 items-center justify-center rounded-btn bg-primary text-on-primary", className)}
    >
      <Icon name="factory" size={22} />
    </span>
  );
}
