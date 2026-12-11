"use client";

import type { EChartsOption } from "echarts";
import { type FormEvent, useMemo, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Chart, type ChartSeries } from "@/components/ui/chart";
import { DataTable } from "@/components/ui/data-table";
import { EmptyState } from "@/components/ui/empty-state";
import { NumberField } from "@/components/ui/number-field";
import { RepeatableList } from "@/components/ui/repeatable-list";
import { type BadgeTone, PrimaryResult, Stats, StatusDot } from "@/components/ui/results";
import { Select } from "@/components/ui/select";
import { StatusMessage } from "@/components/ui/status-message";
import { cx } from "@/components/ui/styles";
import { TextField } from "@/components/ui/text-field";
import {
  type BurnMultipleOutcome,
  calculateBurnMultiple,
} from "@/lib/burn-multiple-calculator/engine";
import { SAAS_ECONOMICS_CURRENCIES, type SaasEconomicsCurrency } from "@/lib/saas-economics/shared";
import {
  calculateStartupRunway,
  STARTUP_RUNWAY_MAX_PLANNED_CHANGES,
  type StartupRunwayProjection,
  type StartupRunwayValues,
} from "@/lib/startup-runway-calculator/engine";

type Kind = "out-monthly" | "in-monthly" | "out-once" | "in-once" | "out-yearly" | "in-yearly";

type Change = { id: string; name: string; amount: string; month: string; kind: Kind };

type Raw = {
  currency: SaasEconomicsCurrency;
  cash: string;
  grossBurn: string;
  mrr: string;
  growth: string;
  netNewMrr: string;
  changes: Change[];
};

type Field = "cash" | "grossBurn" | "mrr" | "growth" | "netNewMrr";
type Errors = Partial<Record<Field | "changes" | "form", string>> & {
  rows?: Record<string, Partial<Record<"name" | "amount" | "month" | "kind", string>>>;
};

type Shown = {
  currency: SaasEconomicsCurrency;
  start: { year: number; month: number };
  base: StartupRunwayValues;
  baseProjection: StartupRunwayProjection;
  flat: StartupRunwayProjection;
  growthText: string;
  burn: BurnMultipleOutcome | null;
  netNewArrCents: number | null;
};

const KINDS: { value: Kind; label: string }[] = [
  { value: "out-monthly", label: "Monthly cost" },
  { value: "in-monthly", label: "Monthly income" },
  { value: "out-once", label: "One-time cost" },
  { value: "in-once", label: "One-time cash in" },
  { value: "out-yearly", label: "Yearly cost" },
  { value: "in-yearly", label: "Yearly income" },
];

const EMPTY: Raw = {
  currency: "USD",
  cash: "",
  grossBurn: "",
  mrr: "",
  growth: "",
  netNewMrr: "",
  changes: [],
};

const SAMPLE: Raw = {
  currency: "USD",
  cash: "650000",
  grossBurn: "55000",
  mrr: "22000",
  growth: "9",
  netNewMrr: "",
  changes: [
    { id: "sample-1", name: "Senior engineer", amount: "9000", month: "5", kind: "out-monthly" },
  ],
};

const FIELDS: Field[] = ["cash", "grossBurn", "mrr", "growth", "netNewMrr"];
const CURRENCY_UNITS = SAAS_ECONOMICS_CURRENCIES.map((value) => ({ value, label: value }));

function money(cents: bigint | number, currency: SaasEconomicsCurrency, compact = false) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    notation: compact ? "compact" : "standard",
    maximumFractionDigits: compact ? 1 : 0,
  }).format(Number(cents) / 100);
}

function monthName(start: Shown["start"], offset: number) {
  return new Intl.DateTimeFormat("en-US", { month: "short", year: "numeric" }).format(
    new Date(start.year, start.month + offset, 1),
  );
}

/** "12.34" to cents, or null when it isn't plain money. */
function cents(value: string): bigint | null {
  const match = /^(-?)(\d{1,13})(?:\.(\d{1,2}))?$/.exec(value.trim());
  if (!match) return null;
  const magnitude = BigInt(match[2]) * 100n + BigInt((match[3] ?? "").padEnd(2, "0"));
  return match[1] ? -magnitude : magnitude;
}

/** Hundredths of a percent from "9" or "9.25". */
function hundredths(value: string): bigint | null {
  return value.trim() === "" ? 0n : cents(value);
}

const decimalText = (value: bigint) => {
  const magnitude = value < 0n ? -value : value;
  return `${value < 0n ? "-" : ""}${magnitude / 100n}.${String(magnitude % 100n).padStart(2, "0")}`;
};

type BurnBand = { label: string; tone: BadgeTone };

function burnBand(outcome: BurnMultipleOutcome | null): BurnBand | null {
  if (!outcome) return null;
  if (outcome.kind === "cash-generating") return { label: "Cash-generating", tone: "success" };
  if (outcome.kind !== "multiple") return null;
  const value = Number(outcome.ratioHundredths) / 100;
  if (value < 1) return { label: "Amazing", tone: "success" };
  if (value < 1.5) return { label: "Great", tone: "success" };
  if (value <= 2) return { label: "Good", tone: "warning" };
  return { label: "Suspect", tone: "danger" };
}

function engineChanges(changes: Change[]) {
  return changes.map((change) => {
    const [direction, frequency] = change.kind.split("-");
    return {
      id: change.id,
      name: change.name,
      direction,
      amount: change.amount,
      startMonth: change.month,
      frequency,
    };
  });
}

function run(raw: Raw): { shown: Shown } | { errors: Errors } {
  const growthText = raw.growth.trim() === "" ? "0" : raw.growth;
  const input = {
    currency: raw.currency,
    cashNow: raw.cash,
    collectedPerMonth: raw.mrr,
    paidOutPerMonth: raw.grossBurn,
    revenueGrowthPercent: growthText,
    expenseGrowthPercent: "",
    plannedChanges: engineChanges(raw.changes),
  };
  const base = calculateStartupRunway(input);
  const errors: Errors = {};
  if (base.status === "invalid") {
    const map: Record<string, Field> = {
      cashNow: "cash",
      collectedPerMonth: "mrr",
      paidOutPerMonth: "grossBurn",
      revenueGrowthPercent: "growth",
    };
    for (const [key, issue] of Object.entries(base.errors)) {
      if (!issue) continue;
      const row = /^plannedChanges\.(.+)\.(name|amount|startMonth|frequency|direction)$/.exec(key);
      if (row) {
        const part =
          row[2] === "startMonth"
            ? "month"
            : row[2] === "name" || row[2] === "amount"
              ? row[2]
              : "kind";
        errors.rows ??= {};
        errors.rows[row[1]] ??= {};
        errors.rows[row[1]][part] ??= issue.message;
      } else if (map[key]) errors[map[key]] ??= issue.message;
      else if (key === "plannedChanges") errors.changes = issue.message;
      else errors.form ??= issue.message;
    }
  }

  // Burn multiple: this month's net burn ÷ net new ARR (net new MRR × 12).
  const override = raw.netNewMrr.trim();
  let netNewMrrCents: bigint | null = null;
  if (override) {
    netNewMrrCents = cents(override);
    if (netNewMrrCents === null)
      errors.netNewMrr = "Use digits with up to two decimals, and a leading minus if MRR shrank.";
  } else {
    const mrr = cents(raw.mrr);
    const rate = hundredths(raw.growth);
    if (mrr !== null && rate !== null) {
      const product = mrr * rate;
      netNewMrrCents = (product + (product < 0n ? -5000n : 5000n)) / 10000n;
    }
  }

  if (Object.keys(errors).length || base.status === "invalid") return { errors };

  const flat = calculateStartupRunway({ ...input, revenueGrowthPercent: "0" });
  if (flat.status === "invalid" || !base.values.projection || !flat.values.projection)
    return { errors: { form: "Something in the form is out of date. Reset and try again." } };

  let burn: BurnMultipleOutcome | null = null;
  let netNewArrCents: number | null = null;
  if (netNewMrrCents !== null) {
    const arr = netNewMrrCents * 12n;
    netNewArrCents = Number(arr);
    const result = calculateBurnMultiple({
      period: "This month",
      currency: raw.currency,
      netCashBurn: decimalText(base.values.netBurnCents),
      netNewArr: decimalText(arr),
    });
    if (result.status === "invalid") {
      return { errors: { netNewMrr: Object.values(result.errors)[0] } };
    }
    burn = result.values.outcome;
  }

  const now = new Date();
  return {
    shown: {
      currency: raw.currency,
      start: { year: now.getFullYear(), month: now.getMonth() },
      base: base.values,
      baseProjection: base.values.projection,
      flat: flat.values.projection,
      growthText,
      burn,
      netNewArrCents,
    },
  };
}

export function StartupRunwayCalculatorClient() {
  const [raw, setRaw] = useState<Raw>(EMPTY);
  const [errors, setErrors] = useState<Errors>({});
  const [shown, setShown] = useState<Shown | null>(null);
  const [stale, setStale] = useState(false);
  const nextId = useRef(1);

  const dirty = FIELDS.some((key) => raw[key].trim() !== "") || raw.changes.length > 0;

  function update(patch: Partial<Raw>) {
    setRaw((current) => ({ ...current, ...patch }));
    if (shown) setStale(true);
  }

  function calculate(next: Raw) {
    const outcome = run(next);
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
    calculate(raw);
  }

  function trySample() {
    setRaw(SAMPLE);
    calculate(SAMPLE);
  }

  function reset() {
    setRaw(EMPTY);
    setErrors({});
    setShown(null);
    setStale(false);
  }

  return (
    <div className="grid gap-10 border-t border-line pt-7 @3xl:grid-cols-[18.5rem_minmax(0,1fr)] @3xl:gap-10">
      <form
        className="flex min-w-0 flex-col gap-3.5 @3xl:border-r @3xl:border-line @3xl:pr-8"
        noValidate
        onSubmit={submit}
      >
        <NumberField
          error={errors.cash}
          label="Cash in the bank"
          onChange={(event) => update({ cash: event.target.value })}
          onUnitChange={(unit) => update({ currency: unit as SaasEconomicsCurrency })}
          placeholder="650000"
          unitValue={raw.currency}
          units={CURRENCY_UNITS}
          value={raw.cash}
        />
        <div className="grid grid-cols-2 gap-2.5">
          <NumberField
            error={errors.grossBurn}
            hint="All costs / mo"
            label="Gross burn"
            onChange={(event) => update({ grossBurn: event.target.value })}
            placeholder="55000"
            unit={raw.currency}
            value={raw.grossBurn}
          />
          <NumberField
            error={errors.mrr}
            hint="Cash collected / mo"
            label="Current MRR"
            onChange={(event) => update({ mrr: event.target.value })}
            placeholder="22000"
            unit={raw.currency}
            value={raw.mrr}
          />
          <NumberField
            error={errors.growth}
            label="MRR growth"
            onChange={(event) => update({ growth: event.target.value })}
            placeholder="9"
            unit="% / mo"
            value={raw.growth}
          />
          <NumberField
            error={errors.netNewMrr}
            hint="Optional"
            label="Net new MRR"
            onChange={(event) => update({ netNewMrr: event.target.value })}
            placeholder="Auto"
            unit={raw.currency}
            value={raw.netNewMrr}
          />
        </div>

        <div className="flex flex-col gap-2 border-t border-line pt-3.5">
          <span className="text-sm font-medium text-muted">
            Planned changes <span className="font-normal text-faint">optional</span>
          </span>
          <RepeatableList
            addLabel="Add hire or event"
            itemKey={(change) => change.id}
            items={raw.changes}
            label="Planned changes"
            max={STARTUP_RUNWAY_MAX_PLANNED_CHANGES}
            min={0}
            newItem={(): Change => {
              nextId.current += 1;
              return {
                id: `change-${nextId.current}`,
                name: "",
                amount: "",
                month: "",
                kind: "out-monthly",
              };
            }}
            onChange={(changes) => update({ changes })}
            renderItem={(change, _index, replace) => {
              const rowErrors = errors.rows?.[change.id];
              return (
                <div className="flex flex-col gap-2">
                  <TextField
                    error={rowErrors?.name}
                    label="What"
                    onChange={(event) => replace({ ...change, name: event.target.value })}
                    placeholder="Senior engineer"
                    value={change.name}
                  />
                  <div className="grid grid-cols-[minmax(0,1fr)_5rem] gap-2">
                    <NumberField
                      error={rowErrors?.amount}
                      label="Amount"
                      onChange={(event) => replace({ ...change, amount: event.target.value })}
                      placeholder="9000"
                      unit={raw.currency}
                      value={change.amount}
                    />
                    <NumberField
                      error={rowErrors?.month}
                      inputMode="numeric"
                      label="Month"
                      onChange={(event) => replace({ ...change, month: event.target.value })}
                      placeholder="5"
                      value={change.month}
                    />
                  </div>
                  <Select
                    className="w-full"
                    error={rowErrors?.kind}
                    label="Type"
                    onChange={(value) => {
                      const kind = KINDS.find((item) => item.value === value)?.value;
                      if (kind) replace({ ...change, kind });
                    }}
                    options={KINDS}
                    value={change.kind}
                  />
                </div>
              );
            }}
          />
          {errors.changes ? <p className="text-xs text-danger">{errors.changes}</p> : null}
        </div>

        {errors.form ? <StatusMessage tone="danger">{errors.form}</StatusMessage> : null}

        <div className="flex items-center gap-2 pt-1">
          <Button className="flex-1" type="submit" variant="primary">
            Calculate runway
          </Button>
          {dirty || shown ? (
            <Button onClick={reset} size="md" type="button" variant="ghost">
              Reset
            </Button>
          ) : null}
        </div>
      </form>

      <section aria-label="Startup runway result" className="min-w-0">
        {stale ? (
          <StatusMessage className="mb-4" tone="neutral">
            Inputs changed. Click Calculate runway to update.
          </StatusMessage>
        ) : null}

        {!shown ? (
          <div className="py-6 @3xl:py-12">
            <EmptyState
              action={
                <Button onClick={trySample} size="sm" variant="secondary">
                  Try $650K cash, $55K burn, $22K MRR
                </Button>
              }
              description="Months of runway, your cash-out month or Default Alive, burn multiple, and how the picture changes if growth stops."
              title="Enter cash, burn and MRR"
            />
          </div>
        ) : (
          <Result shown={shown} stale={stale} />
        )}
      </section>
    </div>
  );
}

type Milestone = {
  month: number;
  when: string;
  collected: number;
  paidOut: number;
  planned: number;
  change: number;
  balance: number;
  flat: number;
};

const MILESTONES = [0, 3, 6, 9, 12, 18, 24, 36, 48, 60];

function Result({ shown, stale }: { shown: Shown; stale: boolean }) {
  const { currency, base, baseProjection: projection, flat, start } = shown;
  const cashOut = projection.cashOut;
  const flatOut = flat.cashOut;
  const band = burnBand(shown.burn);

  const format = useMemo(
    () => (value: number) =>
      new Intl.NumberFormat("en-US", {
        style: "currency",
        currency,
        notation: "compact",
        maximumFractionDigits: 1,
      }).format(value),
    [currency],
  );

  const chart = useMemo(() => {
    const ends = [cashOut?.month ?? 0, flatOut?.month ?? 0, projection.lowestBalance.month];
    const horizon = Math.min(60, Math.max(24, Math.ceil((Math.max(...ends) * 1.25) / 6) * 6));
    const labels = projection.path
      .slice(0, horizon + 1)
      .map((month) => (month.month === 0 ? "Now" : `Mo ${month.month}`));
    const series: ChartSeries[] = [
      {
        name: `Base (${shown.growthText}% / mo growth)`,
        values: projection.path
          .slice(0, horizon + 1)
          .map((month) => Number(month.balanceCents) / 100),
      },
      {
        name: "Flat (0% growth)",
        values: flat.path.slice(0, horizon + 1).map((month) => Number(month.balanceCents) / 100),
      },
    ];
    const option: EChartsOption = {
      series: series.map((item, index) => ({
        name: item.name,
        type: "line",
        data: item.values,
        smooth: 0.25,
        showSymbol: false,
        lineStyle: index === 1 ? { type: "dashed", width: 1.5 } : { width: 2 },
      })),
    };
    return { labels, series, option, horizon };
  }, [projection, flat, cashOut, flatOut, shown.growthText]);

  const rows: Milestone[] = useMemo(() => {
    const months = new Set(MILESTONES.filter((month) => month <= chart.horizon));
    if (cashOut && cashOut.month > 0) months.add(cashOut.month);
    months.add(projection.lowestBalance.month);
    if (projection.coversCostsFromMonth) months.add(projection.coversCostsFromMonth);
    return [...months]
      .sort((a, b) => a - b)
      .map((month) => {
        const row = projection.path[month];
        return {
          month,
          when: month === 0 ? "Now" : `Mo ${month} · ${monthName(start, month)}`,
          collected: Number(row.collectedCents),
          paidOut: Number(row.paidOutCents),
          planned: Number(row.plannedCents),
          change: Number(row.changeCents),
          balance: Number(row.balanceCents),
          flat: Number(flat.path[month].balanceCents),
        };
      });
  }, [projection, flat, cashOut, chart.horizon, start]);

  const alive = cashOut === null && projection.outcome.kind !== "lastsBeyondHorizon";

  let headline: { value: string; unit?: string; lead: string; tone: BadgeTone };
  if (cashOut) {
    headline = {
      value: (Number(cashOut.runwayTenths) / 10).toFixed(1),
      unit: "months",
      lead:
        cashOut.month === 0
          ? "You have no cash left to burn."
          : `Cash runs out in month ${cashOut.month} (${monthName(start, cashOut.month)}) at this growth.`,
      tone:
        Number(cashOut.runwayTenths) < 120
          ? "danger"
          : Number(cashOut.runwayTenths) < 180
            ? "warning"
            : "success",
    };
  } else if (alive) {
    const from = projection.coversCostsFromMonth ?? 1;
    headline = {
      value: "Default Alive",
      lead:
        from <= 1
          ? "Revenue already covers costs. You never run out of cash on this plan."
          : `Revenue covers costs from month ${from} (${monthName(start, from)}), before the cash runs out.`,
      tone: "success",
    };
  } else {
    headline = {
      value: "60+",
      unit: "months",
      lead: "Cash lasts past 5 years, but revenue still doesn't cover costs by then.",
      tone: "success",
    };
  }

  const burnValue =
    shown.burn?.kind === "multiple"
      ? shown.burn.displayValue
      : shown.burn?.kind === "cash-generating"
        ? "None"
        : "—";

  let callout: { tone: "success" | "warning" | "danger" | "neutral"; text: string };
  if (alive) {
    callout = {
      tone: "success",
      text: flatOut
        ? `Default Alive, but only if growth holds. At 0% growth you'd be out of cash in month ${flatOut.month} (${monthName(start, flatOut.month)}).`
        : "Default Alive, even with 0% growth. You can raise on your terms.",
    };
  } else if (cashOut && cashOut.month <= 6) {
    callout = {
      tone: "danger",
      text: "Under 6 months of cash. A raise usually takes 3–6 months, so cut burn or start raising now.",
    };
  } else if (cashOut) {
    callout = {
      tone: cashOut.month <= 12 ? "warning" : "neutral",
      text: `Start raising by month ${cashOut.month - 6} (${monthName(start, cashOut.month - 6)}) to keep a 6-month cushion before cash runs out.`,
    };
  } else {
    callout = {
      tone: "neutral",
      text: "Cash outlasts the 5-year forecast, so there's no rush to raise.",
    };
  }

  return (
    <div className={cx("flex flex-col gap-6 transition-opacity", stale && "opacity-60")}>
      <PrimaryResult
        label="Runway"
        lead={headline.lead}
        tone={headline.tone}
        unit={headline.unit}
        value={headline.value}
      />

      <Stats
        items={[
          {
            label: "Net burn",
            value:
              base.netBurnCents > 0n ? (
                `${money(base.netBurnCents, currency)}/mo`
              ) : (
                <span className="text-success">{money(-base.netBurnCents, currency)}/mo</span>
              ),
            note:
              base.netBurnCents > 0n
                ? `Gross ${money(base.grossBurnCents, currency)}/mo`
                : "Cash-flow positive",
          },
          {
            label: "Burn multiple",
            value: band ? (
              <span
                className={
                  band.tone === "danger"
                    ? "text-danger"
                    : band.tone === "success"
                      ? "text-success"
                      : "text-warning"
                }
              >
                {burnValue}
              </span>
            ) : (
              burnValue
            ),
            note: band
              ? `${band.label} · ${shown.netNewArrCents !== null ? money(shown.netNewArrCents, currency, true) : ""} net new ARR`
              : shown.burn?.kind === "unavailable"
                ? "ARR is shrinking"
                : "No net new ARR",
          },
          {
            label: "Cash trough",
            value: money(projection.lowestBalance.cents, currency, true),
            note:
              projection.lowestBalance.month === 0
                ? "Today"
                : `Month ${projection.lowestBalance.month}`,
          },
          {
            label: "If growth stops",
            value: flatOut ? `${(Number(flatOut.runwayTenths) / 10).toFixed(1)} mo` : "Alive",
            note: flatOut ? `Out ${monthName(start, flatOut.month)}` : "Even at 0% growth",
          },
        ]}
      />

      <StatusMessage tone={callout.tone}>{callout.text}</StatusMessage>

      <div className="flex flex-col gap-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-sm text-muted">Cash in the bank (Now → Mo {chart.horizon})</span>
          {cashOut ? (
            <StatusDot tone="danger">Out in month {cashOut.month}</StatusDot>
          ) : (
            <StatusDot tone="success">Never hits zero</StatusDot>
          )}
        </div>
        <Chart
          format={format}
          height={240}
          label={`Cash balance by month over ${chart.horizon} months, with your growth and with 0% growth`}
          labels={chart.labels}
          option={chart.option}
          series={chart.series}
          type="line"
        />
      </div>

      <DataTable
        columns={[
          { key: "when", label: "Month" },
          {
            key: "collected",
            label: "MRR in",
            type: "number",
            hideBelow: "md",
            render: (row: Milestone) =>
              row.month === 0 ? "—" : money(row.collected, currency, true),
          },
          {
            key: "paidOut",
            label: "Costs out",
            type: "number",
            hideBelow: "md",
            render: (row: Milestone) =>
              row.month === 0 ? "—" : money(row.paidOut, currency, true),
          },
          {
            key: "planned",
            label: "Planned",
            type: "number",
            hideBelow: "lg",
            render: (row: Milestone) =>
              row.planned === 0
                ? "—"
                : `${row.planned > 0 ? "+" : "−"}${money(Math.abs(row.planned), currency, true)}`,
          },
          {
            key: "change",
            label: "Net",
            type: "number",
            render: (row: Milestone) => (
              <span
                className={
                  row.change < 0 ? "text-danger" : row.month === 0 ? undefined : "text-success"
                }
              >
                {row.month === 0
                  ? "—"
                  : `${row.change >= 0 ? "+" : "−"}${money(Math.abs(row.change), currency, true)}`}
              </span>
            ),
          },
          {
            key: "balance",
            label: "Cash",
            type: "number",
            render: (row: Milestone) => (
              <span className={row.balance <= 0 ? "text-danger" : undefined}>
                {money(row.balance, currency, true)}
              </span>
            ),
          },
          {
            key: "flat",
            label: "Cash at 0%",
            type: "number",
            hideBelow: "sm",
            render: (row: Milestone) => (
              <span className={row.flat <= 0 ? "text-danger" : "text-muted"}>
                {money(row.flat, currency, true)}
              </span>
            ),
          },
        ]}
        label="Monthly cash projection milestones"
        rowKey="month"
        rows={rows}
      />
    </div>
  );
}
