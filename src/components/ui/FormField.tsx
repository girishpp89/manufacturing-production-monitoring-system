"use client";

import { useId, type ReactNode } from "react";
import { cx } from "@/lib/cx";
import { ValidationMessage } from "@/components/feedback/ValidationMessage";

/** Props a FormField hands to its control so label, hint and error are announced together. */
export interface FieldControlProps {
  id: string;
  "aria-describedby"?: string;
  "aria-invalid"?: true;
  "aria-required"?: true;
}

interface FormFieldProps {
  label: string;
  /** Extra text after the label, e.g. "(Required when Delayed)". */
  labelHint?: string;
  required?: boolean;
  hint?: string;
  error?: string;
  className?: string;
  /** Render prop receives the ids/ARIA attributes to spread onto the control. */
  children: (control: FieldControlProps) => ReactNode;
}

export function FormField({ label, labelHint, required = false, hint, error, className, children }: FormFieldProps) {
  const id = useId();
  const hintId = hint ? `${id}-hint` : undefined;
  const errorId = error ? `${id}-error` : undefined;
  const describedBy = [errorId, hintId].filter(Boolean).join(" ") || undefined;

  return (
    <div className={cx("flex min-w-0 flex-col gap-1.5", className)}>
      <label htmlFor={id} className="text-label text-on-surface">
        {label}
        {labelHint ? <span className="text-body text-on-surface-secondary"> {labelHint}</span> : null}
        {required ? (
          <span className="text-critical" aria-hidden="true">
            {" "}
            *
          </span>
        ) : null}
      </label>
      {children({
        id,
        "aria-describedby": describedBy,
        ...(error ? { "aria-invalid": true as const } : {}),
        ...(required ? { "aria-required": true as const } : {}),
      })}
      {hint ? (
        <p id={hintId} className="text-caption text-on-surface-secondary">
          {hint}
        </p>
      ) : null}
      {error && errorId ? <ValidationMessage id={errorId}>{error}</ValidationMessage> : null}
    </div>
  );
}
