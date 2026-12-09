"use client";

import { type InputHTMLAttributes, type ReactNode, useId, useRef } from "react";
import { Check } from "@/components/icons";
import { cx, hintText, labelText } from "./styles";

// Checkbox, Switch and ChoiceGroup: native inputs with a custom look, so they
// work in forms, with the keyboard and with screen readers without extra code.

type ToggleProps = {
  label: ReactNode;
  /** A line under the label. */
  description?: ReactNode;
  className?: string;
} & Omit<InputHTMLAttributes<HTMLInputElement>, "type" | "className">;

const box =
  "peer size-4.5 shrink-0 appearance-none rounded-sm border border-line-strong bg-surface transition-colors " +
  "checked:border-accent checked:bg-accent disabled:opacity-50 " +
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-text";

function ToggleLabel({ label, description }: { label: ReactNode; description?: ReactNode }) {
  return (
    <span className="flex min-w-0 flex-col">
      <span className="text-[0.9375rem] leading-snug text-fg">{label}</span>
      {description ? <span className={hintText}>{description}</span> : null}
    </span>
  );
}

/** One on/off choice with a label. */
export function Checkbox({ label, description, className, id, ...input }: ToggleProps) {
  const autoId = useId();
  const inputId = id ?? autoId;
  return (
    <label className={cx("flex cursor-pointer items-start gap-2.5", className)} htmlFor={inputId}>
      <span className="relative mt-0.5 grid place-items-center">
        <input {...input} className={box} id={inputId} type="checkbox" />
        <Check
          aria-hidden
          className="pointer-events-none absolute size-3.5 text-accent-contrast opacity-0 peer-checked:opacity-100"
          strokeWidth={3}
        />
      </span>
      <ToggleLabel description={description} label={label} />
    </label>
  );
}

/** An on/off setting that applies at once (show details, live mode). */
export function Switch({ label, description, className, id, ...input }: ToggleProps) {
  const autoId = useId();
  const inputId = id ?? autoId;
  return (
    <label className={cx("flex cursor-pointer items-start gap-2.5", className)} htmlFor={inputId}>
      <input
        {...input}
        className={cx(
          "relative mt-0.5 h-5 w-9 shrink-0 cursor-pointer appearance-none rounded-full bg-surface-2 transition-colors",
          "border border-line-strong checked:border-accent checked:bg-accent disabled:opacity-50",
          "before:absolute before:top-0.5 before:left-0.5 before:size-3.5 before:rounded-full before:bg-muted before:transition-transform",
          "checked:before:translate-x-4 checked:before:bg-accent-contrast",
          "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-text",
        )}
        id={inputId}
        // biome-ignore lint/a11y/useAriaPropsForRole: a native checkbox reports its own checked state
        role="switch"
        type="checkbox"
      />
      <ToggleLabel description={description} label={label} />
    </label>
  );
}

export type Choice = {
  value: string;
  label: ReactNode;
  description?: ReactNode;
  disabled?: boolean;
};

/**
 * Pick one option (radios) or several (`multiple`, checkboxes).
 * Looks: "list" (stacked, with descriptions), "chips" (wrapped pills, for filters),
 * "segmented" (a joined row, for 2–4 short options).
 */
export function ChoiceGroup({
  label,
  hideLabel,
  hint,
  name,
  choices,
  multiple,
  look = "list",
  value,
  defaultValue,
  onChange,
  className,
}: {
  label: ReactNode;
  hideLabel?: boolean;
  hint?: ReactNode;
  /** The form field name. Made up when not given. */
  name?: string;
  choices: Choice[];
  multiple?: boolean;
  look?: "list" | "chips" | "segmented";
  /** One value, or a list of values when `multiple`. */
  value?: string | string[];
  defaultValue?: string | string[];
  onChange?: (value: string | string[]) => void;
  className?: string;
}) {
  const autoName = useId();
  const groupName = name ?? autoName;
  const selected = (v: string, source?: string | string[]) =>
    source === undefined ? undefined : Array.isArray(source) ? source.includes(v) : source === v;

  const group = useRef<HTMLFieldSetElement>(null);
  function change(choice: string) {
    if (!onChange) return;
    if (!multiple) return onChange(choice);
    // Read what is ticked now, so this works with `value` or `defaultValue`.
    const ticked = group.current?.querySelectorAll<HTMLInputElement>("input:checked") ?? [];
    onChange(Array.from(ticked, (input) => input.value));
  }

  const listItem = "flex cursor-pointer items-start gap-2.5";
  const chip = cx(
    "relative inline-flex h-8 cursor-pointer items-center rounded-full border border-line-strong px-3 text-[0.8125rem] text-muted transition-colors",
    "hover:text-fg has-checked:border-accent-text has-checked:bg-surface-2 has-checked:text-fg",
    "has-focus-visible:ring-2 has-focus-visible:ring-accent-text has-disabled:opacity-50",
  );
  const segment = cx(
    "relative flex h-8 flex-1 cursor-pointer items-center justify-center rounded-[5px] px-3 text-[0.8125rem] whitespace-nowrap text-muted transition-colors",
    "hover:text-fg has-checked:bg-surface has-checked:text-fg has-checked:shadow-sm",
    "has-focus-visible:ring-2 has-focus-visible:ring-accent-text has-disabled:opacity-50",
  );

  return (
    <fieldset className={cx("flex min-w-0 flex-col gap-2", className)} ref={group}>
      <legend className={cx(labelText, "mb-2", hideLabel && "sr-only")}>{label}</legend>
      <div
        className={cx(
          look === "list" && "flex flex-col gap-2.5",
          look === "chips" && "flex flex-wrap gap-2",
          look === "segmented" &&
            "inline-flex w-fit max-w-full gap-0.5 rounded-md bg-surface-2 p-0.5",
        )}
      >
        {choices.map((choice) => {
          const input = (
            <input
              checked={selected(choice.value, value)}
              className={look === "list" ? cx(box, !multiple && "rounded-full") : "sr-only"}
              defaultChecked={selected(choice.value, defaultValue)}
              disabled={choice.disabled}
              name={groupName}
              onChange={() => change(choice.value)}
              type={multiple ? "checkbox" : "radio"}
              value={choice.value}
            />
          );
          if (look === "list") {
            return (
              // biome-ignore lint/a11y/noLabelWithoutControl: the input is inside, in {input}
              <label className={listItem} key={choice.value}>
                <span className="relative mt-0.5 grid place-items-center">
                  {input}
                  {multiple ? (
                    <Check
                      aria-hidden
                      className="pointer-events-none absolute size-3.5 text-accent-contrast opacity-0 peer-checked:opacity-100"
                      strokeWidth={3}
                    />
                  ) : (
                    <span className="pointer-events-none absolute size-1.5 rounded-full bg-accent-contrast opacity-0 peer-checked:opacity-100" />
                  )}
                </span>
                <ToggleLabel description={choice.description} label={choice.label} />
              </label>
            );
          }
          return (
            // biome-ignore lint/a11y/noLabelWithoutControl: the input is inside, in {input}
            <label className={look === "chips" ? chip : segment} key={choice.value}>
              {input}
              {choice.label}
            </label>
          );
        })}
      </div>
      {hint ? <p className={hintText}>{hint}</p> : null}
    </fieldset>
  );
}
