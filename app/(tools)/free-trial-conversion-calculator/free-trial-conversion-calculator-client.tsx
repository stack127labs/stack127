"use client";

import { type FormEvent, useState } from "react";
import { Button } from "@/components/ui/button";
import { ChoiceGroup } from "@/components/ui/choices";
import { type Column, DataTable } from "@/components/ui/data-table";
import { EmptyState } from "@/components/ui/empty-state";
import { NumberField } from "@/components/ui/number-field";
import { RepeatableList } from "@/components/ui/repeatable-list";
import { PrimaryResult, Stats, StatusDot } from "@/components/ui/results";
import { StatusMessage, type Tone } from "@/components/ui/status-message";
import { cx } from "@/components/ui/styles";
import { TextField } from "@/components/ui/text-field";
import {
  calculateFreeTrialConversion,
  type FreeTrialErrors,
  type FreeTrialValues,
  TRIAL_MAX_COHORTS,
  type TrialCohortResult,
  type TrialRate,
  type TrialType,
} from "@/lib/free-trial-conversion-calculator/engine";

type Row = { id: string; name: string; starts: string; paid: string; ageDays: string };
type RowField = "name" | "starts" | "paid" | "ageDays";

type Raw = { trialType: TrialType; windowDays: string; arpa: string; rows: Row[] };

type FormErrors = {
  trialType?: string;
  windowDays?: string;
  arpa?: string;
  rows?: string;
  fields: Record<string, string>;
};

const NO_ERRORS: FormErrors = { fields: {} };

let nextRowId = 0;
function newRow(values: Partial<Omit<Row, "id">> = {}): Row {
  nextRowId += 1;
  return { id: `cohort-${nextRowId}`, name: "", starts: "", paid: "", ageDays: "", ...values };
}

const emptyRaw = (): Raw => ({ trialType: "noCard", windowDays: "", arpa: "", rows: [newRow()] });

const sampleRaw = (): Raw => ({
  trialType: "noCard",
  windowDays: "14",
  arpa: "49",
  rows: [
    newRow({ name: "Oct W2", starts: "420", paid: "71", ageDays: "45" }),
    newRow({ name: "Nov W1", starts: "480", paid: "89", ageDays: "25" }),
    newRow({ name: "Nov W4", starts: "310", paid: "19", ageDays: "6" }),
  ],
});

const MODELS: { value: TrialType; label: string }[] = [
  { value: "noCard", label: "Opt-in" },
  { value: "cardUpfront", label: "Card" },
  { value: "freePlan", label: "Freemium" },
];

/** Typical trial-to-paid bands by model, in percent. */
const BENCHMARKS: Record<TrialType, { low: number; high: number; name: string }> = {
  noCard: { low: 15, high: 25, name: "Opt-in trials" },
  cardUpfront: { low: 40, high: 60, name: "Card-upfront trials" },
  freePlan: { low: 2, high: 5, name: "Freemium plans" },
};

/** The lift we price: two percentage points more of the mature signups paying. */
const LIFT_POINTS = 2;

/** 95% Wilson interval, the same formula the engine uses per cohort. */
function wilson(starts: number, paid: number): { low: number; high: number } | null {
  if (starts <= 0) return null;
  const p = paid / starts;
  const z2 = 1.96 ** 2;
  const d = 1 + z2 / starts;
  const c = p + z2 / (2 * starts);
  const s = 1.96 * Math.sqrt((p * (1 - p)) / starts + z2 / (4 * starts * starts));
  return { low: Math.max(0, (c - s) / d) * 100, high: Math.min(1, (c + s) / d) * 100 };
}

function rateText(rate: TrialRate) {
  if (rate.kind === "none") return "—";
  if (rate.roundedToZero) return "<0.01%";
  return `${(Number(rate.hundredths) / 100).toFixed(1)}%`;
}

const percent = (value: number) => `${value.toFixed(1)}%`;

type Shown = {
  values: FreeTrialValues;
  names: string[];
  ages: (number | null)[];
  arpaCents: number | null;
  trialType: TrialType;
};

function run(raw: Raw): { shown: Shown } | { errors: FormErrors } {
  const [first, ...rest] = raw.rows;
  const result = calculateFreeTrialConversion({
    trialType: raw.trialType,
    starts: first?.starts ?? "",
    paid: first?.paid ?? "",
    windowDays: raw.windowDays,
    ageDays: first?.ageDays ?? "",
    activated: "",
    targetRate: "",
    currency: "USD",
    monthlyPrice: raw.arpa,
    annualPrice: "",
    annualAccounts: "",
    cohorts: rest.map(({ id, name, starts, paid, ageDays }) => ({
      id,
      name,
      starts,
      paid,
      ageDays,
    })),
  });

  const engineErrors: FreeTrialErrors = result.errors;
  if (result.status === "invalid" || Object.keys(engineErrors).length > 0) {
    const fields: Record<string, string> = {};
    for (const [key, message] of Object.entries(engineErrors)) {
      if (!message) continue;
      const main = /^(starts|paid|ageDays)$/.exec(key);
      const extra = /^cohorts\.(\d+)\.(name|starts|paid|ageDays)$/.exec(key);
      if (main && first) fields[`${first.id}.${main[1]}`] = message;
      else if (extra) {
        const row = rest[Number(extra[1])];
        if (row) fields[`${row.id}.${extra[2]}`] = message;
      }
    }
    return {
      errors: {
        trialType: engineErrors.trialType,
        windowDays: engineErrors.windowDays,
        arpa: engineErrors.monthlyPrice,
        rows: engineErrors.cohorts ?? engineErrors.form,
        fields,
      },
    };
  }

  const values = result.values;
  return {
    shown: {
      values,
      names: raw.rows.map((row, index) => row.name.trim() || `Cohort ${index + 1}`),
      ages: raw.rows.map((row) => (row.ageDays.trim() ? Number(row.ageDays) : null)),
      arpaCents: raw.arpa.trim() ? Math.round(Number(raw.arpa) * 100) : null,
      trialType: raw.trialType,
    },
  };
}

export function FreeTrialConversionCalculatorClient() {
  const [raw, setRaw] = useState<Raw>(emptyRaw);
  const [errors, setErrors] = useState<FormErrors>(NO_ERRORS);
  const [shown, setShown] = useState<Shown | null>(null);
  const [stale, setStale] = useState(false);

  const dirty =
    raw.windowDays.trim() !== "" ||
    raw.arpa.trim() !== "" ||
    raw.rows.length > 1 ||
    raw.rows.some((row) => row.name || row.starts || row.paid || row.ageDays);

  function update(next: Partial<Raw>) {
    setRaw((current) => ({ ...current, ...next }));
    if (shown) setStale(true);
  }

  function calculate(next: Raw) {
    const outcome = run(next);
    if ("errors" in outcome) {
      setErrors(outcome.errors);
      return;
    }
    setErrors(NO_ERRORS);
    setShown(outcome.shown);
    setStale(false);
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    calculate(raw);
  }

  function trySample() {
    const next = sampleRaw();
    setRaw(next);
    calculate(next);
  }

  function reset() {
    setRaw(emptyRaw());
    setErrors(NO_ERRORS);
    setShown(null);
    setStale(false);
  }

  const fieldError = (row: Row, field: RowField) => errors.fields[`${row.id}.${field}`];

  return (
    <div className="grid gap-10 border-t border-line pt-7 @3xl:grid-cols-[18.5rem_minmax(0,1fr)] @3xl:gap-10">
      <form
        className="flex min-w-0 flex-col gap-3.5 @3xl:border-r @3xl:border-line @3xl:pr-8"
        noValidate
        onSubmit={submit}
      >
        <ChoiceGroup
          choices={MODELS}
          label="Trial model"
          look="segmented"
          onChange={(value) => update({ trialType: value as TrialType })}
          value={raw.trialType}
        />
        <div className="grid grid-cols-2 gap-2.5">
          <NumberField
            error={errors.windowDays}
            inputMode="numeric"
            label="Trial window"
            onChange={(event) => update({ windowDays: event.target.value })}
            placeholder="14"
            unit="days"
            value={raw.windowDays}
          />
          <NumberField
            error={errors.arpa}
            label="ARPA"
            onChange={(event) => update({ arpa: event.target.value })}
            placeholder="49"
            unit="$/mo"
            value={raw.arpa}
          />
        </div>

        <div className="mt-2 flex flex-col gap-3 border-t border-line pt-4">
          <p className="text-sm font-medium text-muted">Signup cohorts</p>
          <RepeatableList
            addLabel="Add cohort"
            itemKey={(row) => row.id}
            items={raw.rows}
            label="Signup cohorts"
            max={TRIAL_MAX_COHORTS + 1}
            newItem={() => newRow()}
            onChange={(rows) => update({ rows })}
            renderItem={(row, index, change) => (
              <div className="flex flex-col gap-2">
                <TextField
                  error={fieldError(row, "name")}
                  hideLabel
                  label={`Cohort ${index + 1} name`}
                  onChange={(event) => change({ ...row, name: event.target.value })}
                  placeholder={`Cohort ${index + 1}`}
                  value={row.name}
                />
                <div className="grid grid-cols-3 gap-1.5">
                  <NumberField
                    error={fieldError(row, "starts")}
                    inputMode="numeric"
                    label="Starts"
                    onChange={(event) => change({ ...row, starts: event.target.value })}
                    placeholder="420"
                    value={row.starts}
                  />
                  <NumberField
                    error={fieldError(row, "paid")}
                    inputMode="numeric"
                    label="Paid"
                    onChange={(event) => change({ ...row, paid: event.target.value })}
                    placeholder="71"
                    value={row.paid}
                  />
                  <NumberField
                    error={fieldError(row, "ageDays")}
                    inputMode="numeric"
                    label="Age"
                    onChange={(event) => change({ ...row, ageDays: event.target.value })}
                    placeholder="45"
                    unit="d"
                    value={row.ageDays}
                  />
                </div>
              </div>
            )}
          />
          {errors.rows ? <StatusMessage tone="danger">{errors.rows}</StatusMessage> : null}
        </div>

        <div className="flex items-center gap-2 pt-1">
          <Button className="flex-1" type="submit" variant="primary">
            Calculate conversion
          </Button>
          {dirty || shown ? (
            <Button onClick={reset} size="md" type="button" variant="ghost">
              Reset
            </Button>
          ) : null}
        </div>
      </form>

      <section aria-label="Trial conversion results" className="min-w-0">
        {stale ? (
          <StatusMessage className="mb-4" tone="neutral">
            Inputs changed. Click Calculate conversion to update.
          </StatusMessage>
        ) : null}

        {!shown ? (
          <div className="py-6 @3xl:py-12">
            <EmptyState
              action={
                <Button onClick={trySample} size="sm" variant="secondary">
                  Try 3 cohorts on a 14-day trial
                </Button>
              }
              description="Shows your true trial-to-paid rate from finished cohorts only, a 95% range, how you compare for your trial model, and what +2 points is worth."
              title="Enter your signup cohorts to measure conversion"
            />
          </div>
        ) : (
          <Result shown={shown} stale={stale} />
        )}
      </section>
    </div>
  );
}

type TableRow = {
  id: string;
  name: string;
  age: number | null;
  starts: number;
  paid: number;
  rate: string;
  cohort: TrialCohortResult;
};

const COLUMNS: Column<TableRow>[] = [
  { key: "name", label: "Cohort" },
  {
    key: "age",
    label: "Age",
    type: "number",
    format: (value) => `${value} d`,
    hideBelow: "sm",
  },
  { key: "starts", label: "Starts", type: "number" },
  { key: "paid", label: "Paid", type: "number" },
  { key: "rate", label: "Rate" },
  {
    key: "status",
    label: "Status",
    value: (row) => row.cohort.maturity.status,
    render: (row) => {
      const maturity = row.cohort.maturity;
      if (maturity.status === "complete") return <StatusDot tone="success">Mature</StatusDot>;
      if (maturity.status === "provisional")
        return <StatusDot tone="warning">In trial · {String(maturity.daysLeft)} d left</StatusDot>;
      return <StatusDot>No age</StatusDot>;
    },
  },
];

function Result({ shown, stale }: { shown: Shown; stale: boolean }) {
  const { values, names, ages, arpaCents, trialType } = shown;
  const allRows: TrialCohortResult[] = values.cohorts
    ? values.cohorts.rows
    : [
        {
          inputIndex: null,
          name: names[0],
          starts: values.starts,
          paid: values.paid,
          rate: values.rate,
          likely: values.likely,
          maturity: values.maturity,
        },
      ];

  const combined = values.cohorts?.combined;
  const basisStarts = Number(combined ? combined.starts : values.starts);
  const basisPaid = Number(combined ? combined.paid : values.paid);
  const basisRate = combined ? combined.rate : values.rate;
  const leftOut = combined?.leftOut ?? 0;
  const range = wilson(basisStarts, basisPaid);

  const totalStarts = allRows.reduce((sum, row) => sum + Number(row.starts), 0);
  const totalPaid = allRows.reduce((sum, row) => sum + Number(row.paid), 0);
  const blended = totalStarts > 0 ? (totalPaid / totalStarts) * 100 : null;
  const excluded =
    leftOut > 0
      ? allRows
          .filter((row) => row.maturity.status === "provisional")
          .reduce((sum, row) => sum + Number(row.starts), 0)
      : 0;
  const allProvisional =
    allRows.length > 0 && allRows.every((row) => row.maturity.status === "provisional");

  const ratePercent = basisRate.kind === "rate" ? Number(basisRate.hundredths) / 100 : null;
  const band = BENCHMARKS[trialType];
  const liftCents =
    arpaCents === null ? null : Math.round(basisStarts * (LIFT_POINTS / 100) * arpaCents);

  const tableRows: TableRow[] = allRows.map((row, index) => ({
    id: `row-${index}`,
    name: row.inputIndex === null ? names[0] : (names[row.inputIndex + 1] ?? row.name),
    age: row.inputIndex === null ? ages[0] : (ages[row.inputIndex + 1] ?? null),
    starts: Number(row.starts),
    paid: Number(row.paid),
    rate: rateText(row.rate),
    cohort: row,
  }));

  const position: { tone: Tone; text: string } =
    ratePercent === null
      ? { tone: "neutral", text: "No signups to compare yet." }
      : ratePercent < band.low
        ? {
            tone: "warning",
            text: `${band.name} usually convert ${band.low}–${band.high}%. ${percent(ratePercent)} is below that band.`,
          }
        : ratePercent > band.high
          ? {
              tone: "success",
              text: `${band.name} usually convert ${band.low}–${band.high}%. ${percent(ratePercent)} beats that band.`,
            }
          : {
              tone: "success",
              text: `${band.name} usually convert ${band.low}–${band.high}%. ${percent(ratePercent)} sits in the healthy range.`,
            };

  const label =
    leftOut > 0
      ? `True conversion, ${allRows.length - leftOut} mature cohort${allRows.length - leftOut === 1 ? "" : "s"}`
      : "Trial-to-paid conversion";

  return (
    <div className={cx("flex flex-col gap-6 transition-opacity", stale && "opacity-60")}>
      <PrimaryResult
        label={label}
        lead={
          range
            ? `95% range ${percent(range.low)} – ${percent(range.high)} · ${basisPaid.toLocaleString("en-US")} paid of ${basisStarts.toLocaleString("en-US")} starts`
            : "No starts to measure."
        }
        value={rateText(basisRate)}
      />

      <Stats
        items={[
          {
            label: "Naive blended",
            value: blended === null ? "—" : percent(blended),
            note: leftOut > 0 ? "Counts open trials" : "All cohorts",
          },
          {
            label: "Left out",
            value: excluded.toLocaleString("en-US"),
            note: excluded > 0 ? "Signups still in trial" : "Nothing in trial",
          },
          {
            label: "Benchmark",
            value: `${band.low}–${band.high}%`,
            note: band.name,
          },
          {
            label: `+${LIFT_POINTS} pt lift`,
            value:
              liftCents === null ? (
                "—"
              ) : (
                <span className="text-success">
                  +
                  {new Intl.NumberFormat("en-US", {
                    style: "currency",
                    currency: "USD",
                    maximumFractionDigits: 0,
                  }).format(liftCents / 100)}
                  /mo
                </span>
              ),
            note:
              liftCents === null
                ? "Add ARPA to see"
                : `${Math.round(basisStarts * (LIFT_POINTS / 100))} more paying across cohorts`,
          },
        ]}
      />

      {allProvisional ? (
        <StatusMessage tone="warning">
          Every cohort is still inside its trial, so this rate will still rise.
        </StatusMessage>
      ) : leftOut > 0 && blended !== null ? (
        <StatusMessage tone="warning">
          We left out {excluded.toLocaleString("en-US")} signups still in their trial. Counting them{" "}
          {ratePercent === null || Math.abs(blended - ratePercent) < 0.05
            ? `leaves the rate at ${percent(blended)}`
            : blended < ratePercent
              ? `drags the rate down to ${percent(blended)}`
              : `pulls the rate up to ${percent(blended)}`}
          .
        </StatusMessage>
      ) : null}

      <DataTable
        columns={COLUMNS}
        label="Trial conversion by signup cohort"
        rowKey="id"
        rows={tableRows}
      />

      <StatusMessage tone={position.tone}>{position.text}</StatusMessage>
    </div>
  );
}
