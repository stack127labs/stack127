"use client";

import type { EChartsOption } from "echarts";
import { type FormEvent, useMemo, useState } from "react";
import { SplitBars } from "@/components/ui/bars";
import { Button } from "@/components/ui/button";
import { Chart, type ChartSeries } from "@/components/ui/chart";
import { ChoiceGroup } from "@/components/ui/choices";
import { EmptyState } from "@/components/ui/empty-state";
import { NumberField } from "@/components/ui/number-field";
import { Badge, type BadgeTone, PrimaryResult, Stats } from "@/components/ui/results";
import { StatusMessage, type Tone } from "@/components/ui/status-message";
import { cx } from "@/components/ui/styles";
import {
  calculateNetRevenueRetention,
  NRR_CURRENCIES,
  type NrrCurrency,
  type NrrValues,
} from "@/lib/net-revenue-retention-calculator/engine";

type Period = "month" | "quarter" | "year";

type Raw = {
  period: Period;
  currency: NrrCurrency;
  openingMrr: string;
  expansionMrr: string;
  contractionMrr: string;
  churnedMrr: string;
};

type AmountKey = "openingMrr" | "expansionMrr" | "contractionMrr" | "churnedMrr";
type Errors = Partial<Record<AmountKey, string>>;

const EMPTY: Raw = {
  period: "month",
  currency: "USD",
  openingMrr: "",
  expansionMrr: "",
  contractionMrr: "",
  churnedMrr: "",
};

const SAMPLE: Raw = {
  period: "month",
  currency: "USD",
  openingMrr: "100000",
  expansionMrr: "3800",
  contractionMrr: "900",
  churnedMrr: "1900",
};

const PERIODS = [
  { value: "month", label: "Monthly" },
  { value: "quarter", label: "Quarterly" },
  { value: "year", label: "Annual" },
];

const PERIOD_MONTHS: Record<Period, number> = { month: 1, quarter: 3, year: 12 };
const PERIOD_NOUN: Record<Period, string> = { month: "month", quarter: "quarter", year: "year" };
const CURRENCY_UNITS = NRR_CURRENCIES.map((code) => ({ value: code, label: code }));

type Shown = { values: NrrValues; period: Period };

function run(raw: Raw): { shown: Shown } | { errors: Errors } {
  const result = calculateNetRevenueRetention({
    month: new Date().toISOString().slice(0, 7),
    currency: raw.currency,
    openingMrr: raw.openingMrr,
    expansionMrr: raw.expansionMrr.trim() || "0",
    reactivationMrr: "0",
    contractionMrr: raw.contractionMrr.trim() || "0",
    churnedMrr: raw.churnedMrr.trim() || "0",
  });
  if (result.status === "invalid") {
    const { openingMrr, expansionMrr, contractionMrr, churnedMrr } = result.errors;
    return { errors: { openingMrr, expansionMrr, contractionMrr, churnedMrr } };
  }
  if (result.values.openingCents === 0) {
    return { errors: { openingMrr: "Enter starting revenue above 0." } };
  }
  return { shown: { values: result.values, period: raw.period } };
}

function money(cents: number, currency: NrrCurrency, compact = false) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    notation: compact ? "compact" : "standard",
    maximumFractionDigits: compact ? 1 : 0,
  }).format(cents / 100);
}

const pct = (share: number, digits = 1) => `${(share * 100).toFixed(digits)}%`;

function benchmark(annualNrr: number): { label: string; tone: BadgeTone } {
  if (annualNrr >= 1.2) return { label: "Best in class", tone: "success" };
  if (annualNrr >= 1) return { label: "Net expansion", tone: "success" };
  if (annualNrr >= 0.9) return { label: "Slow leak", tone: "warning" };
  return { label: "Shrinking", tone: "danger" };
}

export function NetRevenueRetentionCalculatorClient() {
  const [raw, setRaw] = useState<Raw>(EMPTY);
  const [errors, setErrors] = useState<Errors>({});
  const [shown, setShown] = useState<Shown | null>(null);
  const [stale, setStale] = useState(false);

  const dirty = [raw.openingMrr, raw.expansionMrr, raw.contractionMrr, raw.churnedMrr].some(
    (value) => value.trim() !== "",
  );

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

  const noun = PERIOD_NOUN[raw.period];

  return (
    <div className="grid gap-10 border-t border-line pt-7 @3xl:grid-cols-[18.5rem_minmax(0,1fr)] @3xl:gap-10">
      <form
        className="flex min-w-0 flex-col gap-3.5 @3xl:border-r @3xl:border-line @3xl:pr-8"
        noValidate
        onSubmit={submit}
      >
        <ChoiceGroup
          choices={PERIODS}
          label="Period"
          look="segmented"
          onChange={(value) => update({ period: value as Period })}
          value={raw.period}
        />
        <NumberField
          error={errors.openingMrr}
          hint={`Revenue from existing customers at the start of the ${noun}.`}
          label="Starting revenue"
          onChange={(event) => update({ openingMrr: event.target.value })}
          onUnitChange={(unit) => update({ currency: unit as NrrCurrency })}
          placeholder="100000"
          unitValue={raw.currency}
          units={CURRENCY_UNITS}
          value={raw.openingMrr}
        />
        <NumberField
          error={errors.expansionMrr}
          label="+ Expansion"
          onChange={(event) => update({ expansionMrr: event.target.value })}
          placeholder="3800"
          unit={raw.currency}
          value={raw.expansionMrr}
        />
        <NumberField
          error={errors.contractionMrr}
          label="− Contraction"
          onChange={(event) => update({ contractionMrr: event.target.value })}
          placeholder="900"
          unit={raw.currency}
          value={raw.contractionMrr}
        />
        <NumberField
          error={errors.churnedMrr}
          label="− Churned"
          onChange={(event) => update({ churnedMrr: event.target.value })}
          placeholder="1900"
          unit={raw.currency}
          value={raw.churnedMrr}
        />

        <div className="flex items-center gap-2 pt-1">
          <Button className="flex-1" type="submit" variant="primary">
            Calculate NRR
          </Button>
          {dirty || shown ? (
            <Button onClick={reset} size="md" type="button" variant="ghost">
              Reset
            </Button>
          ) : null}
        </div>
      </form>

      <section aria-label="Net revenue retention" className="min-w-0">
        {stale ? (
          <StatusMessage className="mb-4" tone="neutral">
            Inputs changed. Click Calculate NRR to update.
          </StatusMessage>
        ) : null}

        {!shown ? (
          <div className="py-6 @3xl:py-12">
            <EmptyState
              action={
                <Button onClick={trySample} size="sm" variant="secondary">
                  Try $100K with 3.8% expansion
                </Button>
              }
              description="Shows NRR and GRR, both annualized, what your existing customers are worth in 12 months with zero new sales, and whether upsells are hiding churn."
              title="Enter existing-customer revenue to measure retention"
            />
          </div>
        ) : (
          <Result shown={shown} stale={stale} />
        )}
      </section>
    </div>
  );
}

function interpretation(annualNrr: number, annualGrr: number): { tone: Tone; text: string } {
  if (annualNrr >= 1 && annualGrr < 0.8) {
    return {
      tone: "warning",
      text: `Upsells are hiding churn. NRR looks great, but without expansion you'd keep only ${pct(annualGrr)} of this revenue in a year.`,
    };
  }
  if (annualNrr >= 1) {
    return {
      tone: "success",
      text: "Existing customers grow on their own, and churn stays in check. New sales are pure growth.",
    };
  }
  if (annualNrr >= 0.9) {
    return {
      tone: "warning",
      text: `You lose ${pct(1 - annualNrr)} of existing revenue a year. New sales must refill that before you grow.`,
    };
  }
  return {
    tone: "danger",
    text: `Existing revenue shrinks ${pct(1 - annualNrr)} a year. Fix churn and contraction before you spend more on acquisition.`,
  };
}

function Result({ shown, stale }: { shown: Shown; stale: boolean }) {
  const { values, period } = shown;
  const currency = values.currency;
  const opening = values.openingCents;
  const nrr = values.endingCents / opening;
  // Losses can exceed starting revenue when expansion is large; GRR has no meaning below 0.
  const grr = Math.max(0, (opening - values.contractionCents - values.churnedCents) / opening);
  const perYear = 12 / PERIOD_MONTHS[period];
  const annualNrr = nrr ** perYear;
  const annualGrr = grr ** perYear;
  const badge = benchmark(annualNrr);
  const message = interpretation(annualNrr, annualGrr);
  const noun = PERIOD_NOUN[period];
  const netChange = values.endingCents - opening;

  const { labels, series, option, format } = useMemo(() => {
    const months = Array.from({ length: 13 }, (_, month) => month);
    const perMonth = (ratio: number) => ratio ** (1 / PERIOD_MONTHS[period]);
    const curve = (ratio: number) =>
      months.map((month) => Math.round((opening / 100) * perMonth(ratio) ** month));
    const chartSeries: ChartSeries[] = [
      { name: "NRR (with expansion)", values: curve(nrr) },
      { name: "GRR (churn only)", values: curve(grr) },
    ];
    const chartOption: EChartsOption = {
      series: [
        {
          name: chartSeries[0].name,
          type: "line",
          data: chartSeries[0].values,
          smooth: 0.25,
          showSymbol: false,
          lineStyle: { width: 2 },
        },
        {
          name: chartSeries[1].name,
          type: "line",
          data: chartSeries[1].values,
          smooth: 0.25,
          showSymbol: false,
          lineStyle: { type: "dashed", width: 1.5 },
        },
      ],
    };
    const formatter = new Intl.NumberFormat("en-US", {
      style: "currency",
      currency,
      notation: "compact",
      maximumFractionDigits: 1,
    });
    return {
      labels: months.map((month) => (month === 0 ? "Now" : `Mo ${month}`)),
      series: chartSeries,
      option: chartOption,
      format: (value: number) => formatter.format(value),
    };
  }, [opening, nrr, grr, period, currency]);

  const share = (cents: number) => Number(((cents / opening) * 100).toFixed(2));
  const signed = (cents: number, sign: "+" | "−") => `${sign}${share(cents).toFixed(1)}%`;

  return (
    <div className={cx("flex flex-col gap-6 transition-opacity", stale && "opacity-60")}>
      <div className="flex flex-col gap-2">
        <Badge className="w-fit" tone={badge.tone}>
          {badge.label}
        </Badge>
        <PrimaryResult
          label={period === "year" ? "Net revenue retention" : "Annualized net revenue retention"}
          lead={
            period === "year"
              ? `${money(opening, currency)} became ${money(values.endingCents, currency)} with no new customers.`
              : `${pct(nrr)} per ${noun}, compounded over a year.`
          }
          tone={annualNrr >= 1 ? "success" : annualNrr >= 0.9 ? "neutral" : "danger"}
          value={pct(annualNrr)}
        />
      </div>

      <Stats
        items={[
          {
            label: `GRR / ${noun}`,
            value: pct(grr),
            note: period === "year" ? "Churn and contraction only" : `${pct(annualGrr)} / yr`,
          },
          {
            label: "Net change",
            value: (
              <span className={netChange >= 0 ? "text-success" : "text-danger"}>
                {netChange >= 0 ? "+" : "−"}
                {money(Math.abs(netChange), currency, true)}
              </span>
            ),
            note: `${money(values.endingCents, currency, true)} ending`,
          },
          {
            label: "Expansion rate",
            value: pct(values.expansionCents / opening),
            note: money(values.expansionCents, currency, true),
          },
          {
            label: "Gross churn rate",
            value: pct((values.contractionCents + values.churnedCents) / opening),
            note: money(values.contractionCents + values.churnedCents, currency, true),
          },
        ]}
      />

      <StatusMessage tone={message.tone}>{message.text}</StatusMessage>

      <div className="flex flex-col gap-2">
        <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
          <span className="text-muted">
            Existing {money(opening, currency, true)} over 12 months, zero new sales
          </span>
          <span className="tabular font-mono text-xs text-muted">
            NRR {format(series[0].values[12] ?? 0)} · GRR {format(series[1].values[12] ?? 0)}
          </span>
        </div>
        <Chart
          format={format}
          height={240}
          label="Revenue from today's customers over the next 12 months, with and without expansion"
          labels={labels}
          option={option}
          series={series}
          type="line"
        />
      </div>

      <div className="flex flex-col gap-3">
        <span className="text-sm text-muted">Where existing revenue moved this {noun}</span>
        <SplitBars
          label={`Expansion against churn and contraction this ${noun}, as a share of starting revenue`}
          rows={[
            {
              label: "Expansion",
              left: 0,
              right: share(values.expansionCents),
              display: signed(values.expansionCents, "+"),
            },
            {
              label: "Contraction",
              left: share(values.contractionCents),
              right: 0,
              display: signed(values.contractionCents, "−"),
            },
            {
              label: "Churn",
              left: share(values.churnedCents),
              right: 0,
              display: signed(values.churnedCents, "−"),
            },
          ]}
          series={["Lost", "Expansion"]}
        />
      </div>
    </div>
  );
}
