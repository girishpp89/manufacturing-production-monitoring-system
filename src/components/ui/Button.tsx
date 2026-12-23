import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import { cx } from "@/lib/cx";
import { Icon, type IconName } from "./Icon";

export type ButtonVariant = "primary" | "secondary" | "destructive" | "ghost";
export type ButtonSize = "md" | "sm";

const variantClasses: Record<ButtonVariant, string> = {
  primary: "bg-primary text-on-primary hover:bg-primary-hover",
  secondary: "border border-border-strong bg-surface text-on-surface hover:bg-surface-subtle",
  destructive: "bg-critical text-white hover:bg-critical-hover",
  ghost: "text-primary hover:bg-primary-container/60",
};

// md = 44px (touch target), sm = 40px (DESIGN.md minimum) for dense desktop rows.
const sizeClasses: Record<ButtonSize, string> = {
  md: "min-h-11 px-4 gap-2",
  sm: "min-h-10 px-3 gap-1.5",
};

// Labels may wrap (centred) so long actions never clip in narrow two-button sheet footers.
const baseClasses =
  "inline-flex items-center justify-center rounded-btn text-center text-label select-none transition-colors";

// Only truly disabled controls are dimmed. A loading button (aria-busy) keeps full contrast
// so its "Saving…" label stays readable while the action runs.
const unavailableClasses = "disabled:cursor-not-allowed disabled:opacity-60 aria-busy:cursor-progress";

export function buttonClasses(variant: ButtonVariant = "secondary", size: ButtonSize = "md", className?: string) {
  return cx(baseClasses, variantClasses[variant], sizeClasses[size], unavailableClasses, className);
}

interface ButtonContentProps {
  icon?: IconName;
  iconPosition?: "start" | "end";
  children: ReactNode;
}

function ButtonContent({ icon, iconPosition = "start", children }: ButtonContentProps) {
  return (
    <>
      {icon && iconPosition === "start" ? <Icon name={icon} size={18} /> : null}
      <span className="min-w-0">{children}</span>
      {icon && iconPosition === "end" ? <Icon name={icon} size={18} /> : null}
    </>
  );
}

export interface ButtonProps extends Omit<ComponentProps<"button">, "children"> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  icon?: IconName;
  iconPosition?: "start" | "end";
  /**
   * While true the button stays focusable (so focus is not lost mid-save) but is marked
   * aria-disabled and ignores clicks; the label switches to `loadingLabel`.
   */
  loading?: boolean;
  loadingLabel?: string;
  children: ReactNode;
}

export function Button({
  variant = "secondary",
  size = "md",
  icon,
  iconPosition,
  loading = false,
  loadingLabel = "Saving…",
  type = "button",
  className,
  onClick,
  children,
  ...rest
}: ButtonProps) {
  return (
    <button
      type={type}
      className={buttonClasses(variant, size, className)}
      aria-disabled={loading || undefined}
      aria-busy={loading || undefined}
      onClick={(event) => {
        if (loading) {
          event.preventDefault();
          return;
        }
        onClick?.(event);
      }}
      {...rest}
    >
      <ButtonContent icon={loading ? undefined : icon} iconPosition={iconPosition}>
        {loading ? loadingLabel : children}
      </ButtonContent>
    </button>
  );
}

export interface ButtonLinkProps extends Omit<ComponentProps<typeof Link>, "children" | "className"> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  icon?: IconName;
  iconPosition?: "start" | "end";
  className?: string;
  children: ReactNode;
}

/** Navigation styled as a button. Use for "View Details" etc. — never a <button> inside a link. */
export function ButtonLink({
  variant = "secondary",
  size = "md",
  icon,
  iconPosition,
  className,
  children,
  ...rest
}: ButtonLinkProps) {
  return (
    <Link className={buttonClasses(variant, size, className)} {...rest}>
      <ButtonContent icon={icon} iconPosition={iconPosition}>
        {children}
      </ButtonContent>
    </Link>
  );
}

export interface IconButtonProps extends Omit<ComponentProps<"button">, "children" | "aria-label"> {
  icon: IconName;
  /** Required accessible name (icon-only control). */
  label: string;
  variant?: Extract<ButtonVariant, "secondary" | "ghost">;
}

/** Square 44×44 icon-only button with a required accessible name. */
export function IconButton({ icon, label, variant = "secondary", type = "button", className, ...rest }: IconButtonProps) {
  return (
    <button
      type={type}
      aria-label={label}
      title={label}
      className={cx(
        "inline-flex size-11 shrink-0 items-center justify-center rounded-btn transition-colors",
        variant === "secondary"
          ? "border border-border-strong bg-surface text-on-surface hover:bg-surface-subtle"
          : "text-on-surface-secondary hover:bg-surface-subtle",
        unavailableClasses,
        className,
      )}
      {...rest}
    >
      <Icon name={icon} size={20} />
    </button>
  );
}
