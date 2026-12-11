"use client";

import { type FormEvent, useState } from "react";
import { BarList } from "@/components/ui/bars";
import { Button } from "@/components/ui/button";
import { ChoiceGroup } from "@/components/ui/choices";
import { type Column, DataTable } from "@/components/ui/data-table";
import { EmptyState } from "@/components/ui/empty-state";
import { NumberField } from "@/components/ui/number-field";
import { PrimaryResult, Stats } from "@/components/ui/results";
import { StatusMessage } from "@/components/ui/status-message";
import { cx } from "@/components/ui/styles";
import {
  CHURN_PERIOD_MONTHS,
  type ChurnConversion,
  type ChurnPeriod,
  type ChurnPeriodRow,
  convertChurnRate,
} from "@/lib/churn-rate-converter/engine";

type Raw = { rate: string; period: ChurnPeriod };

const EMPTY: Raw = { rate: "", period: "month" };
const SAMPLE: Raw = { rate: "5", period: "month" };
const QUICK_RATES = ["1", "2", "3", "5", "8"];

const PERIODS = [
  { value: "month", label: "Monthly" },
  { value: "quarter", label: "Quarterly" },
  { value: "year", label: "Annual" },
];

const NAMES: Record<ChurnPeriod, { adjective: string; short: string; noun: string }> = {
  month: { adjective: "Monthly", short: "mo", noun: "month" },
  quarter: { adjective: "Quarterly", short: "qtr", noun: "quarter" },
  year: { adjective: "Annual", short: "yr", noun: "year" },
};

const COHORT_MONTHS = [0, 3, 6, 12, 24, 36];

/** Hundredths of a percent → "46.0%", keeping tiny rates visible instead of "0.0%". */
function formatHundredths(hundredths: number, roundedToZero = false) {
  if (roundedToZero) return "<0.01%";
  if (hundredths > 0 && hundredths < 10) return `${(hundredths / 100).toFixed(2)}%`;
  return `${(hundredths / 100).toFixed(1)}%`;
}

const rowFor = (values: ChurnConversion, period: ChurnPeriod) =>
  values.rows.find((row) => row.period === period) as ChurnPeriodRow;

/** Monthly retention as a 0–1 share, from the exact source rate. */
const monthlyRetention = (values: ChurnConversion) =>
  (1 - values.source.hundredths / 10000) ** (1 / CHURN_PERIOD_MONTHS[values.source.period]);

type Shown = { values: ChurnConversion };

export function ChurnRateConverterClient() {
  const [raw, setRaw] = useState<Raw>(EMPTY);
  const [error, setError] = useState<string | undefined>();
  const [shown, setShown] = useState<Shown | null>(null);
  const [stale, setStale] = useState(false);

  function update(next: Partial<Raw>) {
    setRaw((current) => ({ ...current, ...next }));
    if (shown) setStale(true);
  }

  function calculate(next: Raw) {
    const result = convertChurnRate(next);
    if (result.status === "invalid") {
      setError(result.errors.rate?.message ?? result.errors.period?.message);
      return;
    }
    setError(undefined);
    setShown({ values: result.values });
    setStale(false);
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    calculate(raw);
  }

  function trySample() {
    setRaw(SAMPLE);
    calculate(SAMPLE);
  }

  function reset() {
    setRaw(EMPTY);
    setError(undefined);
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
        <ChoiceGroup
          choices={PERIODS}
          label="Your rate is"
          look="segmented"
          onChange={(value) => update({ period: value as ChurnPeriod })}
          value={raw.period}
        />
        <NumberField
          error={error}
          label="Churn rate"
          onChange={(event) => update({ rate: event.target.value })}
          placeholder="5"
          unit={`% / ${NAMES[raw.period].short}`}
          value={raw.rate}
        />
        <div className="flex flex-wrap gap-1.5">
          {QUICK_RATES.map((rate) => (
            <Button
              aria-pressed={raw.rate.trim() === rate}
              className={cx(raw.rate.trim() === rate && "border-accent-text text-fg")}
              key={rate}
              onClick={() => update({ rate })}
              size="sm"
              type="button"
            >
              {rate}%
            </Button>
          ))}
        </div>

        <div className="flex items-center gap-2 pt-1">
          <Button className="flex-1" type="submit" variant="primary">
            Convert
          </Button>
          {raw.rate.trim() || shown ? (
            <Button onClick={reset} size="md" type="button" variant="ghost">
              Reset
            </Button>
          ) : null}
        </div>
      </form>

      <section aria-label="Converted churn rates" className="min-w-0">
        {stale ? (
          <StatusMessage className="mb-4" tone="neutral">
            Inputs changed. Click Convert to update.
          </StatusMessage>
        ) : null}

        {!shown ? (
          <div className="py-6 @3xl:py-12">
            <EmptyState
              action={
                <Button onClick={trySample} size="sm" variant="secondary">
                  Try 5% monthly churn
                </Button>
              }
              description="Converts monthly, quarterly and annual churn with compounding, shows how far the quick ×12 guess is off, and how many of 100 customers are left over time."
              title="Enter a churn rate to convert it"
            />
          </div>
        ) : (
          <Result stale={stale} values={shown.values} />
        )}
      </section>
    </div>
  );
}

function Result({ values, stale }: { values: ChurnConversion; stale: boolean }) {
  const source = values.source;
  const lead = rowFor(values, values.leadPeriod);
  const sourceText = formatHundredths(source.hundredths);
  const steps = CHURN_PERIOD_MONTHS[lead.period] / CHURN_PERIOD_MONTHS[source.period];
  const formula =
    steps >= 1
      ? `1 − (1 − ${source.hundredths / 10000})^${steps}`
      : `1 − (1 − ${source.hundredths / 10000})^(1/${1 / steps})`;

  const retention = monthlyRetention(values);
  const lifespanMonths =
    values.lifetime.kind === "finite"
      ? (values.lifetime.tenths / 10) * CHURN_PERIOD_MONTHS[values.lifetime.period]
      : null;
  const halfLife =
    retention < 1 && retention > 0
      ? Math.log(0.5) / Math.log(retention)
      : retention === 0
        ? 0
        : null;

  const naive = lead.linearEstimate;
  const gap = naive ? (naive.hundredths - lead.churn.hundredths) / 100 : 0;
  const naiveSign = steps >= 1 ? `× ${steps}` : `÷ ${1 / steps}`;

  const cohort = COHORT_MONTHS.map((month) => {
    const left = 100 * retention ** month;
    return {
      label:
        month === 0
          ? "Start"
          : month % 12 === 0
            ? `Month ${month} (${month / 12} yr)`
            : `Month ${month}`,
      value: left,
      display: `${left >= 1 || left === 0 ? Math.round(left) : "<1"} left`,
    };
  });

  return (
    <div className={cx("flex flex-col gap-6 transition-opacity", stale && "opacity-60")}>
      <PrimaryResult
        label={`${NAMES[lead.period].adjective} churn · ${formula}`}
        lead={`${sourceText} per ${NAMES[source.period].noun} compounds to this. ${formatHundredths(lead.retention.hundredths, lead.retention.roundedToZero)} retained per ${NAMES[lead.period].noun}.`}
        unit={`/ ${NAMES[lead.period].noun}`}
        value={formatHundredths(lead.churn.hundredths, lead.churn.roundedToZero)}
      />

      {naive ? (
        <StatusMessage tone={Math.abs(gap) >= 1 ? "warning" : "neutral"}>
          {naive.overHundred
            ? `The quick ${sourceText} ${naiveSign} guess gives ${formatHundredths(naive.hundredths)}, which is impossible. Churn compounds.`
            : `The quick ${sourceText} ${naiveSign} guess gives ${formatHundredths(naive.hundredths)}, which ${gap >= 0 ? "overstates" : "understates"} it by ${Math.abs(gap).toFixed(1)} pts.`}
        </StatusMessage>
      ) : null}

      <Stats
        items={[
          ...values.rows.map((row) => ({
            label: `${NAMES[row.period].adjective}${row.isSource ? " (yours)" : ""}`,
            value: formatHundredths(row.churn.hundredths, row.churn.roundedToZero),
            note: `${formatHundredths(row.retention.hundredths, row.retention.roundedToZero)} kept`,
          })),
          {
            label: "Avg lifespan",
            value: lifespanMonths === null ? "—" : `${lifespanMonths.toFixed(1)} mo`,
            note: halfLife === null ? "No churn" : `Half gone in ${halfLife.toFixed(1)} mo`,
          },
        ]}
      />

      <div className="flex flex-col gap-3">
        <span className="text-sm text-muted">Out of 100 customers who start together</span>
        <BarList max={100} rows={cohort} />
      </div>

      <ReferenceTable period={source.period} />
    </div>
  );
}

type ReferenceRow = { id: string; rate: string; month: number; quarter: number; year: number };

const REFERENCE_RATES = ["1", "2", "3", "5", "8", "10"];

function referenceRows(period: ChurnPeriod): ReferenceRow[] {
  const rows: ReferenceRow[] = [];
  for (const rate of REFERENCE_RATES) {
    const result = convertChurnRate({ rate, period });
    if (result.status !== "valid") continue;
    const [month, quarter, year] = result.values.rows;
    rows.push({
      id: `${period}-${rate}`,
      rate: `${rate}%`,
      month: month.churn.hundredths,
      quarter: quarter.churn.hundredths,
      year: year.churn.hundredths,
    });
  }
  return rows;
}

const REFERENCE_COLUMNS: Column<ReferenceRow>[] = [
  { key: "month", label: "Monthly", type: "number", format: (value) => formatHundredths(value) },
  {
    key: "quarter",
    label: "Quarterly",
    type: "number",
    format: (value) => formatHundredths(value),
  },
  { key: "year", label: "Annual", type: "number", format: (value) => formatHundredths(value) },
];

function ReferenceTable({ period }: { period: ChurnPeriod }) {
  const rows = referenceRows(period);
  const columns: Column<ReferenceRow>[] = [
    { key: "rate", label: `${NAMES[period].adjective} input` },
    ...REFERENCE_COLUMNS.filter((column) => column.key !== period),
  ];
  return (
    <div className="flex flex-col gap-2">
      <span className="text-sm text-muted">Common {NAMES[period].noun}ly rates, converted</span>
      <DataTable
        columns={columns}
        label={`Common ${NAMES[period].noun}ly churn rates converted to other periods`}
        rowKey="id"
        rows={rows}
      />
    </div>
  );
}
