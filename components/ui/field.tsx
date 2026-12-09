import type { ReactNode } from "react";
import { cx, hintText, labelText } from "./styles";

/** The ids a control needs to link to its label, hint and error. */
export function fieldIds(id: string, hint?: ReactNode, error?: ReactNode) {
  const describedBy = [hint ? `${id}-hint` : null, error ? `${id}-error` : null].filter(Boolean);
  return {
    "aria-describedby": describedBy.length ? describedBy.join(" ") : undefined,
    "aria-invalid": error ? true : undefined,
  } as const;
}

/**
 * The label, hint and error around any input, so every field lines up the same way.
 * The fields (TextField, NumberField, …) use it; use it directly for a custom control.
 */
export function Field({
  id,
  label,
  hideLabel,
  hint,
  error,
  children,
  className,
}: {
  /** The control's id. */
  id: string;
  label: ReactNode;
  /** Keep the label for screen readers only (e.g. a search box in a toolbar). */
  hideLabel?: boolean;
  hint?: ReactNode;
  error?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={cx("flex min-w-0 flex-col gap-1.5", className)}>
      <label className={cx(labelText, hideLabel && "sr-only")} htmlFor={id}>
        {label}
      </label>
      {children}
      {error ? (
        <p className="text-[0.8125rem] leading-snug text-danger" id={`${id}-error`}>
          {error}
        </p>
      ) : hint ? (
        <p className={hintText} id={`${id}-hint`}>
          {hint}
        </p>
      ) : null}
    </div>
  );
}
