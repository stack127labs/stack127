import { type InputHTMLAttributes, type ReactNode, useId } from "react";
import { ChevronDown } from "@/components/icons";
import { Field, fieldIds } from "./field";
import { controlBox, controlSize, cx } from "./styles";

type Unit = { value: string; label: string };

/**
 * A number, with an optional fixed unit ("GB", "%") or a unit picker (`units`).
 * Uses a text input with a numeric keyboard, so typing "1.5" or "-" is never blocked mid-way.
 */
export function NumberField({
  label,
  hideLabel,
  hint,
  error,
  className,
  id,
  unit,
  units,
  unitValue,
  defaultUnit,
  onUnitChange,
  ...input
}: {
  label: ReactNode;
  hideLabel?: boolean;
  hint?: ReactNode;
  error?: ReactNode;
  className?: string;
  /** A fixed unit shown inside the box. */
  unit?: string;
  /** Units to choose from, shown as a picker on the right. */
  units?: Unit[];
  unitValue?: string;
  defaultUnit?: string;
  onUnitChange?: (unit: string) => void;
} & Omit<InputHTMLAttributes<HTMLInputElement>, "className" | "type">) {
  const autoId = useId();
  const inputId = id ?? autoId;
  return (
    <Field
      className={className}
      error={error}
      hideLabel={hideLabel}
      hint={hint}
      id={inputId}
      label={label}
    >
      <div
        className={cx(
          controlBox,
          "flex items-stretch overflow-hidden focus-within:border-accent-text focus-within:ring-2 focus-within:ring-accent-text/25",
          Boolean(error) && "border-danger",
        )}
      >
        <input
          inputMode="decimal"
          {...input}
          {...fieldIds(inputId, hint, error)}
          className={cx(
            controlSize,
            "tabular min-w-0 flex-1 bg-transparent outline-none placeholder:text-faint",
          )}
          id={inputId}
          type="text"
        />
        {unit ? (
          <span className="flex items-center pr-3 text-sm text-muted select-none">{unit}</span>
        ) : null}
        {units ? (
          <span className="relative flex items-center border-l border-line">
            <select
              aria-label="Unit"
              className="h-full appearance-none bg-transparent pr-8 pl-3 text-sm text-fg outline-none focus-visible:bg-surface-2"
              defaultValue={unitValue === undefined ? defaultUnit : undefined}
              disabled={input.disabled}
              onChange={(event) => onUnitChange?.(event.target.value)}
              value={unitValue}
            >
              {units.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
            <ChevronDown
              aria-hidden
              className="pointer-events-none absolute right-2.5 size-4 text-faint"
            />
          </span>
        ) : null}
      </div>
    </Field>
  );
}
