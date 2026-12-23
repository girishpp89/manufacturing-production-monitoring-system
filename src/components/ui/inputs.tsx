import type { ComponentProps } from "react";
import { cx } from "@/lib/cx";
import { Icon } from "./Icon";

// Shared control styling: 44px tall, 8px radius, 3:1 input boundary (border-input token),
// critical border when aria-invalid. Focus ring comes from the global :focus-visible rule.
const controlClasses =
  "w-full min-w-0 rounded-btn border border-border-input bg-surface text-body text-on-surface " +
  "placeholder:text-on-surface-muted aria-invalid:border-critical aria-invalid:border-2 " +
  "disabled:cursor-not-allowed disabled:bg-surface-subtle disabled:text-on-surface-muted";

export function TextInput({ className, type = "text", ...rest }: ComponentProps<"input">) {
  return <input type={type} className={cx(controlClasses, "min-h-11 px-3", className)} {...rest} />;
}

interface SearchInputProps extends Omit<ComponentProps<"input">, "type"> {
  /** Accessible name when the field has no visible <label> (e.g. toolbar search). */
  "aria-label"?: string;
}

/** Search field with a leading icon. Native type="search" gives Escape-to-clear in most browsers. */
export function SearchInput({ className, ...rest }: SearchInputProps) {
  return (
    <div className={cx("relative min-w-0", className)}>
      <Icon name="search" size={20} className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-on-surface-secondary" />
      <input type="search" className={cx(controlClasses, "min-h-11 pr-3 pl-10")} {...rest} />
    </div>
  );
}

/** Native <select> (best keyboard, touch and screen-reader support) with the design's chevron. */
export function Select({ className, children, ...rest }: ComponentProps<"select">) {
  return (
    <div className={cx("relative min-w-0", className)}>
      <select className={cx(controlClasses, "min-h-11 cursor-pointer appearance-none pr-10 pl-3")} {...rest}>
        {children}
      </select>
      <Icon
        name="keyboardArrowDown"
        size={20}
        className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-on-surface-secondary"
      />
    </div>
  );
}

export function Textarea({ className, rows = 3, ...rest }: ComponentProps<"textarea">) {
  return <textarea rows={rows} className={cx(controlClasses, "min-h-20 resize-y px-3 py-2.5", className)} {...rest} />;
}
