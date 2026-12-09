"use client";

import {
  type CalendarDate,
  type CalendarDateTime,
  parseDate,
  parseDateTime,
  parseTime,
  type Time,
} from "@internationalized/date";
import {
  type ReactNode,
  useContext,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
} from "react";
import {
  Button as AriaButton,
  Calendar,
  CalendarCell,
  CalendarGrid,
  CalendarGridBody,
  CalendarGridHeader,
  CalendarHeaderCell,
  DateInput,
  DatePicker,
  DatePickerStateContext,
  DateSegment,
  Dialog,
  DialogTrigger,
  FieldError,
  Group,
  Heading,
  Label,
  ListBox,
  ListBoxItem,
  Popover,
  Text,
  TimeField,
  useLocale,
} from "react-aria-components";
import { CalendarDays, ChevronLeft, ChevronRight, Clock } from "@/components/icons";
import { useDialogPortal } from "./dialog";
import { cx, hintText, labelText, popoverBox } from "./styles";

type Mode = "date" | "time" | "datetime";

type Props = {
  label: ReactNode;
  hideLabel?: boolean;
  hint?: ReactNode;
  error?: ReactNode;
  /** "date" (default), "time", or "datetime". */
  mode?: Mode;
  /** ISO string: "2026-12-09", "14:30" or "2026-12-09T14:30". */
  value?: string | null;
  defaultValue?: string;
  /** Gets the ISO string, or null when the field is cleared. */
  onChange?: (value: string | null) => void;
  /** Earliest and latest date the calendar allows, as "2026-12-09". */
  min?: string;
  max?: string;
  /** Minutes between the times in the time list. Typing any minute still works. */
  minuteStep?: number;
  name?: string;
  disabled?: boolean;
  required?: boolean;
  className?: string;
};

function parse(mode: Mode, value: string | null | undefined) {
  if (!value) return null;
  try {
    if (mode === "time") return parseTime(value);
    if (mode === "datetime") return parseDateTime(value);
    return parseDate(value.slice(0, 10));
  } catch {
    return null;
  }
}

/** ISO without seconds, so "14:30" goes in and "14:30" comes out. */
function format(mode: Mode, value: { toString(): string } | null) {
  if (!value) return null;
  const iso = value.toString();
  if (mode === "date") return iso;
  return iso.replace(/(T?\d{2}:\d{2}):00(\.0+)?$/, "$1");
}

/* ---- pieces ---- */

const noop = () => () => {};
/** False on the server and during hydration, true after. */
function useMounted() {
  return useSyncExternalStore(
    noop,
    () => true,
    () => false,
  );
}

const box =
  "flex h-9 w-full min-w-0 items-center rounded-md border border-line-strong bg-surface text-fg transition-colors " +
  "hover:border-[color-mix(in_srgb,var(--text)_35%,transparent)] " +
  "data-focus-within:border-accent-text data-focus-within:ring-2 data-focus-within:ring-accent-text/25 " +
  "data-invalid:border-danger data-disabled:cursor-not-allowed data-disabled:opacity-50";

function Segments() {
  // The date's order and separators follow the visitor's locale, which the
  // server can't know. Draw the segments only in the browser.
  if (!useMounted()) return <span className="flex-1" />;
  return (
    <DateInput className="tabular flex min-w-0 flex-1 overflow-hidden px-3 text-base whitespace-nowrap sm:text-[0.9375rem]">
      {(segment) => (
        <DateSegment
          className={cx(
            "rounded-xs px-px outline-none caret-transparent",
            "data-placeholder:text-faint data-[type=literal]:px-0 data-[type=literal]:text-faint",
            "data-focused:bg-accent data-focused:text-accent-contrast",
          )}
          segment={segment}
        />
      )}
    </DateInput>
  );
}

const iconButton =
  "mr-1 grid size-7 shrink-0 place-items-center rounded-sm text-muted outline-none transition-colors " +
  "hover:bg-surface-2 hover:text-fg data-pressed:bg-surface-2 data-focus-visible:ring-2 data-focus-visible:ring-accent-text";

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

const navButton =
  "grid size-8 place-items-center rounded-md text-muted outline-none transition-colors " +
  "hover:bg-surface-2 hover:text-fg data-focus-visible:ring-2 data-focus-visible:ring-accent-text " +
  "data-disabled:opacity-30";

function MonthCalendar() {
  return (
    <Calendar className="w-[17.5rem]">
      <header className="mb-2 flex items-center justify-between gap-2">
        <AriaButton className={navButton} slot="previous">
          <ChevronLeft aria-hidden className="size-4" />
        </AriaButton>
        <Heading className="font-display text-sm font-semibold text-fg" />
        <AriaButton className={navButton} slot="next">
          <ChevronRight aria-hidden className="size-4" />
        </AriaButton>
      </header>
      <CalendarGrid className="w-full border-collapse" weekdayStyle="short">
        <CalendarGridHeader>
          {(day) => (
            <CalendarHeaderCell className="pb-1 text-xs font-medium text-faint">
              {day.slice(0, 2)}
            </CalendarHeaderCell>
          )}
        </CalendarGridHeader>
        <CalendarGridBody>
          {(date) => (
            <CalendarCell
              className={cx(
                "tabular m-px grid size-9 cursor-default place-items-center rounded-md text-sm text-fg outline-none transition-colors",
                "hover:bg-surface-2 data-outside-month:invisible",
                "data-today:font-semibold data-today:text-accent-text",
                "data-selected:bg-accent data-selected:text-accent-contrast! data-selected:hover:bg-accent",
                "data-focus-visible:ring-2 data-focus-visible:ring-accent-text",
                "data-disabled:text-faint data-disabled:opacity-40 data-unavailable:line-through",
              )}
              date={date}
            />
          )}
        </CalendarGridBody>
      </CalendarGrid>
    </Calendar>
  );
}

/** A scrolling list of times. The chosen time is selected and scrolled into view. */
function TimeList({
  value,
  onPick,
  step,
  className,
}: {
  value: Time | null;
  onPick: (time: Time) => void;
  step: number;
  className?: string;
}) {
  const { locale } = useLocale();
  const items = useMemo(() => {
    const fmt = new Intl.DateTimeFormat(locale, { hour: "numeric", minute: "2-digit" });
    const list: { id: string; label: string }[] = [];
    for (let m = 0; m < 24 * 60; m += Math.max(1, step)) {
      const id = `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
      list.push({ id, label: fmt.format(new Date(2000, 0, 1, Math.floor(m / 60), m % 60)) });
    }
    return list;
  }, [locale, step]);
  const selected = value
    ? `${String(value.hour).padStart(2, "0")}:${String(value.minute).padStart(2, "0")}`
    : null;

  return (
    <ListBox
      aria-label="Times"
      autoFocus={selected ? "first" : undefined}
      className={cx("overflow-y-auto outline-none", className)}
      disallowEmptySelection
      items={items}
      onSelectionChange={(keys) => {
        const key = keys === "all" ? null : [...keys][0];
        if (key) onPick(parseTime(String(key)));
      }}
      selectedKeys={selected ? [selected] : []}
      selectionMode="single"
    >
      {(item) => (
        <ListBoxItem
          className={cx(
            "tabular cursor-default rounded-md px-3 py-1.5 text-sm whitespace-nowrap text-fg outline-none",
            "data-focused:bg-surface-2 data-selected:bg-accent data-selected:text-accent-contrast",
          )}
          id={item.id}
        >
          {item.label}
        </ListBoxItem>
      )}
    </ListBox>
  );
}

/** Inside a datetime picker's popover: the time list wired to the picker. */
function PickerTimeList({ step }: { step: number }) {
  const state = useContext(DatePickerStateContext);
  // Close only after the picked time is saved. Closing in the same click makes
  // the picker save the date with its placeholder time (12:00 AM) instead.
  const [closeAfterSave, setCloseAfterSave] = useState(false);
  useEffect(() => {
    if (closeAfterSave && state?.value) {
      setCloseAfterSave(false);
      state.setOpen(false);
    }
  }, [closeAfterSave, state]);
  if (!state) return null;
  return (
    <TimeList
      className="h-40 w-full border-t border-line pt-2 sm:w-32 sm:h-[18.5rem] sm:border-t-0 sm:border-l sm:pt-0 sm:pl-2"
      onPick={(time) => {
        state.setTimeValue(time);
        if (state.dateValue) setCloseAfterSave(true);
      }}
      step={step}
      value={(state.timeValue as Time | null) ?? null}
    />
  );
}

/**
 * A date, a time, or both. The visitor types into the segments or picks from
 * our own calendar and time list. Values are ISO strings ("2026-12-09",
 * "14:30", "2026-12-09T14:30"), and `name` sends the same string with a form.
 */
export function DateTimeField({
  label,
  hideLabel,
  hint,
  error,
  mode = "date",
  value,
  defaultValue,
  onChange,
  min,
  max,
  minuteStep = 15,
  name,
  disabled,
  required,
  className,
}: Props) {
  const wrapper = cx("flex min-w-0 flex-col gap-1.5", className);
  // Inside a Dialog the popover must open in the dialog, or it lands behind it.
  const portal = useDialogPortal() ?? undefined;
  const labelEl = <Label className={cx(labelText, hideLabel && "sr-only")}>{label}</Label>;
  const shared = {
    className: wrapper,
    isDisabled: disabled,
    isInvalid: Boolean(error),
    isRequired: required,
    name,
    validationBehavior: "aria" as const,
  };

  // Time has no calendar, so it keeps its own value for the list to show.
  const [ownTime, setOwnTime] = useState<Time | null>(() => parse("time", defaultValue) as Time);
  if (mode === "time") {
    const current = value !== undefined ? (parse("time", value) as Time | null) : ownTime;
    const change = (next: Time | null) => {
      if (value === undefined) setOwnTime(next);
      onChange?.(format("time", next));
    };
    return (
      <TimeField {...shared} onChange={change} value={current}>
        {labelEl}
        <Group className={box}>
          <Segments />
          <DialogTrigger>
            <AriaButton aria-label="Choose a time" className={iconButton} isDisabled={disabled}>
              <Clock aria-hidden className="size-4" />
            </AriaButton>
            <Popover
              UNSTABLE_portalContainer={portal}
              className={cx(popoverBox, "w-36 p-1")}
              offset={6}
              placement="bottom end"
            >
              <Dialog aria-label="Times" className="outline-none">
                {({ close }) => (
                  <TimeList
                    className="max-h-64"
                    onPick={(time) => {
                      change(time);
                      close();
                    }}
                    step={minuteStep}
                    value={current}
                  />
                )}
              </Dialog>
            </Popover>
          </DialogTrigger>
        </Group>
        <Messages error={error} hint={hint} />
      </TimeField>
    );
  }

  const withTime = mode === "datetime";
  return (
    <DatePicker<CalendarDate | CalendarDateTime>
      {...shared}
      defaultValue={parse(mode, defaultValue) as CalendarDate | CalendarDateTime | null}
      granularity={withTime ? "minute" : "day"}
      maxValue={max ? parseDate(max) : undefined}
      minValue={min ? parseDate(min) : undefined}
      onChange={(next) => onChange?.(format(mode, next))}
      shouldCloseOnSelect={!withTime}
      value={
        value === undefined
          ? undefined
          : (parse(mode, value) as CalendarDate | CalendarDateTime | null)
      }
    >
      {labelEl}
      <Group className={box}>
        <Segments />
        <AriaButton aria-label="Open calendar" className={iconButton}>
          <CalendarDays aria-hidden className="size-4" />
        </AriaButton>
      </Group>
      <Messages error={error} hint={hint} />
      <Popover
        UNSTABLE_portalContainer={portal}
        className={cx(popoverBox, "p-3")}
        offset={6}
        placement="bottom end"
      >
        <Dialog aria-label="Calendar" className="flex flex-col gap-2 outline-none sm:flex-row">
          <MonthCalendar />
          {withTime ? <PickerTimeList step={minuteStep} /> : null}
        </Dialog>
      </Popover>
    </DatePicker>
  );
}
