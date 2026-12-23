import { cx } from "@/lib/cx";
import { iconPaths, type IconName } from "./icon-paths";

export type { IconName };

interface IconProps {
  name: IconName;
  /** Rendered size in px (square). Defaults to 20. */
  size?: number;
  className?: string;
  /**
   * Accessible name. Omit for decorative icons next to visible text (the default):
   * the icon is then hidden from assistive technology.
   */
  label?: string;
}

/** Material Symbols Outlined icon rendered as inline SVG; inherits text colour. */
export function Icon({ name, size = 20, className, label }: IconProps) {
  return (
    <svg
      viewBox="0 -960 960 960"
      width={size}
      height={size}
      fill="currentColor"
      className={cx("shrink-0", className)}
      focusable="false"
      {...(label ? { role: "img", "aria-label": label } : { "aria-hidden": true })}
    >
      <path d={iconPaths[name]} />
    </svg>
  );
}
