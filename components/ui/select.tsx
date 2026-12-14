"use client";

import type { ReactNode } from "react";
import {
  Button as AriaButton,
  Select as AriaSelect,
  ComboBox,
  FieldError,
  Group,
  Input,
  Label,
  ListBox,
  ListBoxItem,
  Popover,
  SelectValue,
  Text,
} from "react-aria-components";
import { Check, ChevronDown } from "@/components/icons";
import { useDialogPortal } from "./dialog";
import { controlBox, controlSize, cx, hintText, labelText, popoverBox } from "./styles";

export type SelectOption = { value: string; label: string; description?: string };

type Props = {
  label: ReactNode;
  /** Keep the label for screen readers only (toolbars, sort menus). */
  hideLabel?: boolean;
  options: SelectOption[];
  value?: string | null;
  defaultValue?: string;
  onChange?: (value: string | null) => void;
  placeholder?: string;
  hint?: ReactNode;
  error?: ReactNode;
  disabled?: boolean;
  name?: string;
  /** Type to filter the options. For long lists (countries, TLDs). */
  searchable?: boolean;
  className?: string;
};

const popover = cx(popoverBox, "min-w-(--trigger-width) sm:max-w-[28rem] p-1");

/** The option list. A Select passes its options; a ComboBox reads them from its own `defaultItems`. */
function Options({ items }: { items?: SelectOption[] }) {
  return (
    <ListBox className="max-h-72 outline-none" items={items}>
      {(option: SelectOption) => (
        <ListBoxItem
          className={cx(
            "group flex cursor-default items-start gap-2 rounded-sm px-2 py-1.5 text-sm text-fg outline-none",
            "data-focused:bg-surface-2 data-disabled:opacity-50",
          )}
          id={option.value}
          textValue={option.label}
        >
          <span className="flex min-w-0 flex-1 flex-col">
            <span className="truncate">{option.label}</span>
            {option.description ? (
              <Text className="text-xs text-muted" slot="description">
                {option.description}
              </Text>
            ) : null}
          </span>
          <Check
            aria-hidden
            className="mt-0.5 size-4 shrink-0 text-accent-text opacity-0 group-data-selected:opacity-100"
          />
        </ListBoxItem>
      )}
    </ListBox>
  );
}

function Messages({ hint, error }: { hint?: ReactNode; error?: ReactNode }) {
  if (error)
    return <FieldError className="text-[0.8125rem] leading-snug text-danger">{error}</FieldError>;
  if (hint)
    return (
      <Text className={hintText} slot="description">
        {hint}
      </Text>
    );
  return null;
}

/** A dropdown. With `searchable`, the visitor can type to filter the options. */
export function Select({
  label,
  hideLabel,
  options,
  value,
  defaultValue,
  onChange,
  placeholder = "Choose…",
  hint,
  error,
  disabled,
  name,
  searchable,
  className,
}: Props) {
  const wrapper = cx("flex min-w-0 flex-col gap-1.5", className);
  // Inside a Dialog the list must open in the dialog, or it lands behind it.
  const portal = useDialogPortal() ?? undefined;
  const labelEl = <Label className={cx(labelText, hideLabel && "sr-only")}>{label}</Label>;
  const change = (key: unknown) => onChange?.(key === null ? null : String(key));

  if (searchable) {
    return (
      <ComboBox
        className={wrapper}
        defaultItems={options}
        defaultValue={defaultValue}
        isDisabled={disabled}
        isInvalid={Boolean(error)}
        name={name}
        onChange={change}
        validationBehavior="aria"
        value={value}
      >
        {labelEl}
        <Group
          className={cx(
            controlBox,
            "flex items-center data-focus-within:border-accent-text data-focus-within:ring-2 data-focus-within:ring-accent-text/25",
          )}
        >
          <Input
            autoComplete="off"
            className={cx(
              controlSize,
              "min-w-0 flex-1 bg-transparent outline-none placeholder:text-faint",
            )}
            placeholder={placeholder}
          />
          <AriaButton
            aria-label="Show options"
            className="grid h-9 w-9 place-items-center text-faint outline-none"
          >
            <ChevronDown aria-hidden className="size-4" />
          </AriaButton>
        </Group>
        <Messages error={error} hint={hint} />
        <Popover
          UNSTABLE_portalContainer={portal}
          className={popover}
          offset={4}
          placement="bottom start"
        >
          <Options />
        </Popover>
      </ComboBox>
    );
  }

  return (
    <AriaSelect
      className={wrapper}
      defaultValue={defaultValue}
      isDisabled={disabled}
      isInvalid={Boolean(error)}
      name={name}
      onChange={change}
      placeholder={placeholder}
      validationBehavior="aria"
      value={value}
    >
      {labelEl}
      <AriaButton
        className={cx(
          controlBox,
          controlSize,
          "flex items-center justify-between gap-2 text-left outline-none",
          "data-focus-visible:border-accent-text data-focus-visible:ring-2 data-focus-visible:ring-accent-text/25",
        )}
      >
        <SelectValue className="truncate data-placeholder:text-faint">
          {/* Only the option's name in the box, not its description. */}
          {({ selectedText, defaultChildren, isPlaceholder }) =>
            isPlaceholder ? defaultChildren : selectedText
          }
        </SelectValue>
        <ChevronDown aria-hidden className="size-4 shrink-0 text-faint" />
      </AriaButton>
      <Messages error={error} hint={hint} />
      <Popover
        UNSTABLE_portalContainer={portal}
        className={popover}
        offset={4}
        placement="bottom start"
      >
        <Options items={options} />
      </Popover>
    </AriaSelect>
  );
}

/** A multi-choice dropdown (for filters where visitors can pick one or several items). */
export function MultiSelect({
  label,
  hideLabel,
  options,
  value,
  onChange,
  placeholder = "Choose...",
  hint,
  error,
  disabled,
  name,
  className,
}: {
  label: ReactNode;
  hideLabel?: boolean;
  options: SelectOption[];
  value: readonly string[];
  onChange?: (value: string[]) => void;
  placeholder?: string;
  hint?: ReactNode;
  error?: ReactNode;
  disabled?: boolean;
  name?: string;
  className?: string;
}) {
  const wrapper = cx("flex min-w-0 flex-col gap-1.5", className);
  const portal = useDialogPortal() ?? undefined;
  const labelEl = <Label className={cx(labelText, hideLabel && "sr-only")}>{label}</Label>;

  return (
    <AriaSelect
      className={wrapper}
      isDisabled={disabled}
      isInvalid={Boolean(error)}
      name={name}
      onChange={(keys) => onChange?.(keys.map(String))}
      placeholder={placeholder}
      selectionMode="multiple"
      validationBehavior="aria"
      value={value}
    >
      {labelEl}
      <AriaButton
        className={cx(
          controlBox,
          controlSize,
          "flex items-center justify-between gap-2 text-left outline-none",
          "data-focus-visible:border-accent-text data-focus-visible:ring-2 data-focus-visible:ring-accent-text/25",
        )}
      >
        <SelectValue className="truncate data-placeholder:text-faint">
          {({ selectedText, selectedItems, defaultChildren, isPlaceholder }) =>
            isPlaceholder || selectedItems.length === 0
              ? defaultChildren
              : selectedItems.length === 1
                ? selectedText
                : `${selectedItems.length} selected`
          }
        </SelectValue>
        <ChevronDown aria-hidden className="size-4 shrink-0 text-faint" />
      </AriaButton>
      <Messages error={error} hint={hint} />
      <Popover
        UNSTABLE_portalContainer={portal}
        className={popover}
        offset={4}
        placement="bottom start"
      >
        <Options items={options} />
      </Popover>
    </AriaSelect>
  );
}
