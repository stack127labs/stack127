import {
  type InputHTMLAttributes,
  type ReactNode,
  type TextareaHTMLAttributes,
  useId,
} from "react";
import { Search } from "@/components/icons";
import { Field, fieldIds } from "./field";
import { controlBox, controlSize, cx } from "./styles";

type FieldProps = {
  label: ReactNode;
  hideLabel?: boolean;
  hint?: ReactNode;
  error?: ReactNode;
  className?: string;
};

/** A one-line text input. `type="search"` adds a search icon and a clear button. */
export function TextField({
  label,
  hideLabel,
  hint,
  error,
  className,
  id,
  type = "text",
  ...input
}: FieldProps & Omit<InputHTMLAttributes<HTMLInputElement>, "className">) {
  const autoId = useId();
  const inputId = id ?? autoId;
  const search = type === "search";
  return (
    <Field
      className={className}
      error={error}
      hideLabel={hideLabel}
      hint={hint}
      id={inputId}
      label={label}
    >
      <div className="relative">
        {search ? (
          <Search
            aria-hidden
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-faint"
          />
        ) : null}
        <input
          {...input}
          {...fieldIds(inputId, hint, error)}
          className={cx(controlBox, controlSize, search && "pl-9")}
          id={inputId}
          type={type}
        />
      </div>
    </Field>
  );
}

/** A multi-line text input. Grows to `rows` lines; the visitor can resize it taller. */
export function TextArea({
  label,
  hideLabel,
  hint,
  error,
  className,
  id,
  rows = 5,
  mono,
  ...input
}: FieldProps & { mono?: boolean } & Omit<
    TextareaHTMLAttributes<HTMLTextAreaElement>,
    "className"
  >) {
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
      <textarea
        {...input}
        {...fieldIds(inputId, hint, error)}
        className={cx(
          controlBox,
          "resize-y px-3 py-2 text-base leading-relaxed sm:text-[0.9375rem]",
          mono && "font-mono sm:text-sm",
        )}
        id={inputId}
        rows={rows}
      />
    </Field>
  );
}
