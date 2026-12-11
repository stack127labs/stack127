"use client";

import Link from "next/link";
import { type FormEvent, useEffect, useState } from "react";
import { ActionButton } from "@/components/ui/action-button";
import { Button } from "@/components/ui/button";
import { ChoiceGroup } from "@/components/ui/choices";
import { DataTable } from "@/components/ui/data-table";
import { EmptyState } from "@/components/ui/empty-state";
import { NumberField } from "@/components/ui/number-field";
import { PrimaryResult, Stats } from "@/components/ui/results";
import { Select } from "@/components/ui/select";
import { StatusMessage } from "@/components/ui/status-message";
import { cx } from "@/components/ui/styles";
import { StepTimeline } from "@/components/ui/timeline";
import {
  calculateKdpPaymentDate,
  formatKdpPaymentMonth,
  type KdpPaymentMonth,
} from "@/lib/kdp-payment-date-calculator/engine";

type Method = "eft" | "wire" | "check";

type Draft = { month: string; method: Method; amount: string };

type Errors = Partial<Record<keyof Draft, string>>;

type Payday = {
  /** The day KDP sends money: the 29th, or the last day of a short month. */
  sent: Date;
  /** The next business day when `sent` falls on a weekend. */
  lands: Date;
  shifted: boolean;
};

type ScheduleRow = {
  id: string;
  sales: KdpPaymentMonth;
  report: Date;
  standard: Payday;
  expanded: Payday;
};

type Shown = {
  draft: Draft;
  today: Date;
  sales: KdpPaymentMonth;
  standard: Payday;
  expanded: Payday;
  report: Date;
  amountCents: number | null;
  rollover: null | { months: number; payday: Payday | null; paidMonth: KdpPaymentMonth };
  schedule: ScheduleRow[];
};

const METHODS = [
  { value: "eft", label: "EFT ($0)" },
  { value: "wire", label: "Wire ($100)" },
  { value: "check", label: "Check ($100)" },
];

const METHOD_NAME: Record<Method, string> = { eft: "EFT", wire: "wire", check: "check" };
const THRESHOLD_CENTS: Record<Method, number> = { eft: 0, wire: 10_000, check: 10_000 };
const ARRIVAL: Record<Method, string> = {
  eft: "Arrives in 1–5 business days",
  wire: "Arrives in 1–3 business days",
  check: "Mailed, can take weeks",
};

const EMPTY: Draft = { month: "", method: "eft", amount: "" };

const monthKey = (month: KdpPaymentMonth) =>
  `${month.year}-${String(month.month).padStart(2, "0")}`;

const shortMonth = (month: KdpPaymentMonth) =>
  new Date(month.year, month.month - 1, 1).toLocaleDateString("en-US", {
    month: "short",
    year: "numeric",
  });

const dateText = (date: Date) =>
  date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });

const dayText = (date: Date) =>
  date.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" });

const usd = (cents: number) =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: cents % 100 === 0 ? 0 : 2,
  }).format(cents / 100);

const DAY_MS = 86_400_000;
const daysBetween = (from: Date, to: Date) =>
  Math.round(
    (Date.UTC(to.getFullYear(), to.getMonth(), to.getDate()) -
      Date.UTC(from.getFullYear(), from.getMonth(), from.getDate())) /
      DAY_MS,
  );

function addMonths(month: KdpPaymentMonth, count: number): KdpPaymentMonth {
  const index = month.year * 12 + month.month - 1 + count;
  return { year: Math.floor(index / 12), month: (index % 12) + 1 };
}

function paydayIn(month: KdpPaymentMonth): Payday {
  const last = new Date(month.year, month.month, 0).getDate();
  const sent = new Date(month.year, month.month - 1, Math.min(29, last));
  const lands = new Date(sent);
  while (lands.getDay() === 0 || lands.getDay() === 6) lands.setDate(lands.getDate() + 1);
  return { sent, lands, shifted: lands.getTime() !== sent.getTime() };
}

/** The engine's payment month for this sales month, standard or expanded. */
function paymentMonth(sales: KdpPaymentMonth, distribution: "standard" | "expanded") {
  const result = calculateKdpPaymentDate({ reportedMonth: monthKey(sales), distribution });
  return result.status === "valid" ? result.values.paymentMonth : null;
}

function scheduleRow(sales: KdpPaymentMonth): ScheduleRow | null {
  const standard = paymentMonth(sales, "standard");
  const expanded = paymentMonth(sales, "expanded");
  if (!standard || !expanded) return null;
  const next = addMonths(sales, 1);
  return {
    id: monthKey(sales),
    sales,
    report: new Date(next.year, next.month - 1, 15),
    standard: paydayIn(standard),
    expanded: paydayIn(expanded),
  };
}

function compute(draft: Draft, today: Date): { shown: Shown } | { errors: Errors } {
  const errors: Errors = {};
  const result = calculateKdpPaymentDate({ reportedMonth: draft.month, distribution: "standard" });
  if (result.status === "invalid") {
    errors.month = result.issues.find((issue) => issue.field === "reportedMonth")?.message;
  }
  let amountCents: number | null = null;
  const amountText = draft.amount.trim();
  if (amountText) {
    const match = /^\$?(\d{1,9})(?:\.(\d{1,2}))?$/.exec(amountText.replace(/,/g, ""));
    amountCents = match ? Number(match[1]) * 100 + Number((match[2] ?? "").padEnd(2, "0")) : null;
    if (amountCents === null || amountCents <= 0)
      errors.amount = "Enter a monthly royalty above $0, up to two decimals.";
  }
  if (Object.values(errors).some(Boolean) || result.status !== "valid") return { errors };

  const sales = result.values.reportedMonth;
  const row = scheduleRow(sales);
  if (!row) return { errors: { month: "Pick a month from 2007 to 2100." } };

  const threshold = THRESHOLD_CENTS[draft.method];
  let rollover: Shown["rollover"] = null;
  if (amountCents !== null && threshold > 0 && amountCents < threshold) {
    const months = Math.ceil(threshold / amountCents);
    const paidMonth = addMonths(sales, months - 1);
    const paidRow = scheduleRow(paidMonth);
    rollover = { months, payday: paidRow?.standard ?? null, paidMonth };
  }

  const schedule: ScheduleRow[] = [];
  for (let offset = 0; offset < 12; offset += 1) {
    const item = scheduleRow(addMonths(sales, offset));
    if (item) schedule.push(item);
  }

  return {
    shown: {
      draft,
      today,
      sales,
      standard: row.standard,
      expanded: row.expanded,
      report: row.report,
      amountCents,
      rollover,
      schedule,
    },
  };
}

/** RFC 5545 text escaping: backslash, semicolon, comma and newlines. */
const icsText = (value: string) =>
  value.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");

const icsDate = (date: Date) =>
  `${date.getFullYear()}${String(date.getMonth() + 1).padStart(2, "0")}${String(date.getDate()).padStart(2, "0")}`;

/** Folds a content line at 75 octets, continuing with CRLF and one space. */
function icsFold(line: string) {
  const bytes = new TextEncoder().encode(line);
  if (bytes.length <= 75) return line;
  const parts: string[] = [];
  let current = "";
  let size = 0;
  for (const char of line) {
    const length = new TextEncoder().encode(char).length;
    if (size + length > (parts.length ? 74 : 75)) {
      parts.push(current);
      current = "";
      size = 0;
    }
    current += char;
    size += length;
  }
  parts.push(current);
  return parts.join("\r\n ");
}

function buildIcs(schedule: ScheduleRow[], method: Method) {
  const stamp = new Date()
    .toISOString()
    .replace(/[-:]/g, "")
    .replace(/\.\d{3}/, "");
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//stack127//KDP payment date calculator//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    `X-WR-CALNAME:${icsText("KDP paydays")}`,
  ];
  for (const row of schedule) {
    const end = new Date(row.standard.lands);
    end.setDate(end.getDate() + 1);
    lines.push(
      "BEGIN:VEVENT",
      `UID:kdp-payday-${row.id}-${method}@stack127.com`,
      `DTSTAMP:${stamp}`,
      `DTSTART;VALUE=DATE:${icsDate(row.standard.lands)}`,
      `DTEND;VALUE=DATE:${icsDate(end)}`,
      `SUMMARY:${icsText(`KDP payday, ${formatKdpPaymentMonth(row.sales)} sales`)}`,
      `DESCRIPTION:${icsText(`KDP pays royalties for ${formatKdpPaymentMonth(row.sales)} sales by ${METHOD_NAME[method]}, around the 29th. ${ARRIVAL[method]}. Expanded Distribution royalties come a month later, around ${dateText(row.expanded.lands)}.`)}`,
      "TRANSP:TRANSPARENT",
      "END:VEVENT",
    );
  }
  lines.push("END:VCALENDAR");
  return `${lines.map(icsFold).join("\r\n")}\r\n`;
}

export function KdpPaymentDateCalculatorClient() {
  const [draft, setDraft] = useState<Draft>(EMPTY);
  const [errors, setErrors] = useState<Errors>({});
  const [shown, setShown] = useState<Shown | null>(null);
  const [stale, setStale] = useState(false);
  const [today, setToday] = useState<Date | null>(null);

  // The month list depends on the visitor's clock, so build it after mount.
  useEffect(() => setToday(new Date()), []);

  const thisMonth: KdpPaymentMonth | null = today
    ? { year: today.getFullYear(), month: today.getMonth() + 1 }
    : null;
  const options = thisMonth
    ? Array.from({ length: 24 }, (_, index) => addMonths(thisMonth, index - 18))
        .reverse()
        .map((month) => ({ value: monthKey(month), label: formatKdpPaymentMonth(month) }))
    : [];

  const dirty = draft.month !== "" || draft.amount.trim() !== "" || draft.method !== "eft";

  function update(patch: Partial<Draft>) {
    setDraft((current) => ({ ...current, ...patch }));
    if (shown) setStale(true);
  }

  function run(next: Draft) {
    if (!today) return;
    const outcome = compute(next, today);
    if ("errors" in outcome) {
      setErrors(outcome.errors);
      return;
    }
    setErrors({});
    setShown(outcome.shown);
    setStale(false);
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    run(draft);
  }

  function tryPreset() {
    if (!thisMonth) return;
    const preset: Draft = { month: monthKey(thisMonth), method: "eft", amount: "450" };
    setDraft(preset);
    run(preset);
  }

  function reset() {
    setDraft(EMPTY);
    setErrors({});
    setShown(null);
    setStale(false);
  }

  return (
    <div className="grid gap-10 border-t border-line pt-7 @3xl:grid-cols-[18.5rem_minmax(0,1fr)] @3xl:gap-10">
      <form
        className="flex min-w-0 flex-col gap-4 @3xl:border-r @3xl:border-line @3xl:pr-8"
        noValidate
        onSubmit={submit}
      >
        <Select
          className="w-full"
          error={errors.month}
          label="Sales month"
          onChange={(value) => update({ month: value ?? "" })}
          options={options}
          placeholder="Pick a month"
          value={draft.month || null}
        />

        <ChoiceGroup
          choices={METHODS}
          label="Payout method"
          look="segmented"
          onChange={(value) => {
            if (value === "eft" || value === "wire" || value === "check") update({ method: value });
          }}
          value={draft.method}
        />

        <NumberField
          error={errors.amount}
          hint="Checks the $100 minimum for wire and check."
          label={
            <span>
              Monthly royalty <span className="font-normal text-faint">optional</span>
            </span>
          }
          onChange={(event) => update({ amount: event.target.value })}
          placeholder="450"
          unit="USD"
          value={draft.amount}
        />

        <div className="flex items-center gap-2 pt-1">
          <Button className="flex-1" disabled={!today} type="submit" variant="primary">
            Find payday
          </Button>
          {dirty || shown ? (
            <Button onClick={reset} size="md" type="button" variant="ghost">
              Reset
            </Button>
          ) : null}
        </div>
      </form>

      <section aria-label="KDP payment date result" className="min-w-0">
        {stale ? (
          <StatusMessage className="mb-4" tone="neutral">
            Inputs changed. Click Find payday to update.
          </StatusMessage>
        ) : null}

        {!shown ? (
          <div className="py-6 @3xl:py-12">
            <EmptyState
              action={
                <Button disabled={!thisMonth} onClick={tryPreset} size="sm" variant="secondary">
                  {thisMonth
                    ? `Try ${formatKdpPaymentMonth(thisMonth)} sales, paid by EFT`
                    : "Try this month's sales"}
                </Button>
              }
              description="The day KDP pays you, when the report posts, the $100 wire and check minimum, and a 12-month payday calendar."
              title="Pick the month your books sold"
            />
          </div>
        ) : (
          <Result shown={shown} stale={stale} />
        )}
      </section>
    </div>
  );
}

function Result({ shown, stale }: { shown: Shown; stale: boolean }) {
  const { draft, today, sales, standard, expanded, report, amountCents, rollover, schedule } =
    shown;
  const method = draft.method;
  const heldBeyondSchedule = rollover !== null && rollover.payday === null;
  const payday = rollover?.payday ?? standard;
  const away = daysBetween(today, payday.lands);
  const monthEnd = new Date(sales.year, sales.month, 0);
  const afterClose = daysBetween(monthEnd, standard.lands);

  const awayText =
    away > 1
      ? `${away} days away`
      : away === 1
        ? "Tomorrow"
        : away === 0
          ? "Today"
          : `Paid ${-away} days ago`;

  const summary = [
    `KDP payday for ${formatKdpPaymentMonth(sales)} sales: ${dateText(payday.lands)} by ${METHOD_NAME[method]}`,
    `Report posts: ${dateText(report)}`,
    `Expanded Distribution: ${dateText(expanded.lands)}`,
    ...schedule.map(
      (row) =>
        `${shortMonth(row.sales)} sales → ${dateText(row.standard.lands)} (Expanded ${dateText(row.expanded.lands)})`,
    ),
  ].join("\n");

  return (
    <div className={cx("flex flex-col gap-6 transition-opacity", stale && "opacity-60")}>
      <PrimaryResult
        label={`KDP payday for ${formatKdpPaymentMonth(sales)} sales`}
        lead={
          heldBeyondSchedule
            ? `Balance stays under the $100 ${METHOD_NAME[method]} minimum for ${rollover.months.toLocaleString("en-US")} months. Switch to EFT for monthly payouts.`
            : `${awayText}. ${ARRIVAL[method]}${payday.shifted ? `, after the ${dayText(payday.sent)} weekend date moves to Monday` : ""}.`
        }
        tone={heldBeyondSchedule ? "warning" : "accent"}
        value={heldBeyondSchedule ? "Held until $100" : dateText(payday.lands)}
      />

      {rollover ? (
        <StatusMessage tone="warning">
          {usd(amountCents ?? 0)} a month is under the $100 {METHOD_NAME[method]} minimum. KDP holds
          it until the balance reaches $100, which takes {rollover.months.toLocaleString("en-US")}{" "}
          months
          {rollover.payday
            ? `, so this money lands with ${formatKdpPaymentMonth(rollover.paidMonth)}'s payment`
            : ` (about ${Math.round(rollover.months / 12).toLocaleString("en-US")} years)`}
          . Switch to EFT to get paid every month.
        </StatusMessage>
      ) : null}

      <Stats
        items={[
          {
            label: "Expanded Distribution",
            value: dateText(expanded.lands),
            note: "One month later",
          },
          { label: "Report posts", value: dateText(report), note: "About the 15th" },
          {
            label: "Threshold",
            value: THRESHOLD_CENTS[method] ? usd(THRESHOLD_CENTS[method]) : "$0",
            note: `${METHODS.find((item) => item.value === method)?.label.split(" ")[0]} minimum`,
          },
          { label: "After month ends", value: `${afterClose} days`, note: "Standard payout" },
        ]}
      />

      <StepTimeline
        steps={[
          {
            id: "close",
            title: "Sales month closes",
            detail: `Every sale in ${formatKdpPaymentMonth(sales)} counts`,
            meta: dateText(monthEnd),
          },
          {
            id: "report",
            title: "Royalty report posts",
            detail: "Final numbers show in your KDP reports",
            meta: `${dateText(report)} · +${daysBetween(monthEnd, report)}d`,
          },
          {
            id: "pay",
            title: `KDP pays by ${METHOD_NAME[method]}`,
            detail: standard.shifted
              ? `The 29th falls on ${dayText(standard.sent)}, so it lands the next business day`
              : ARRIVAL[method],
            meta: `${dateText(standard.lands)} · +${afterClose}d`,
            tone: "accent",
          },
        ]}
      />

      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-sm text-muted">Next 12 paydays</span>
          <ActionButton
            data={() => buildIcs(schedule, method)}
            filename={`kdp-paydays-${monthKey(sales)}.ics`}
            kind="download"
            label="Download .ics calendar"
            type="text/calendar;charset=utf-8"
          />
        </div>
        <DataTable
          columns={[
            {
              key: "sales",
              label: "Sales month",
              value: (row: ScheduleRow) => row.id,
              render: (row: ScheduleRow) => (
                <span className={cx(row.id === monthKey(sales) && "font-medium text-accent-text")}>
                  {shortMonth(row.sales)}
                  {row.id === monthKey(sales) ? (
                    <span className="text-xs text-faint"> · selected</span>
                  ) : null}
                </span>
              ),
            },
            {
              key: "report",
              label: "Report",
              value: (row: ScheduleRow) => row.report.getTime(),
              render: (row: ScheduleRow) => dateText(row.report),
              hideBelow: "md",
            },
            {
              key: "standard",
              label: "Payday",
              value: (row: ScheduleRow) => row.standard.lands.getTime(),
              render: (row: ScheduleRow) => (
                <span className="tabular">{dayText(row.standard.lands)}</span>
              ),
            },
            {
              key: "expanded",
              label: "Expanded",
              value: (row: ScheduleRow) => row.expanded.lands.getTime(),
              render: (row: ScheduleRow) => (
                <span className="tabular">{dateText(row.expanded.lands)}</span>
              ),
              hideBelow: "sm",
            },
          ]}
          label="12-month KDP payday schedule"
          rowKey="id"
          rows={schedule}
        />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 text-[0.8125rem]">
        <ActionButton kind="copy" label="Copy schedule" text={summary} variant="ghost" />
        <Link
          className="text-muted underline decoration-line-strong underline-offset-4 hover:text-fg"
          href="/kdp-royalty-calculator"
        >
          Estimate the royalty →
        </Link>
      </div>
    </div>
  );
}
