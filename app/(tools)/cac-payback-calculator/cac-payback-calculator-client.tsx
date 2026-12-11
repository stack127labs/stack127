"use client";

import type { EChartsOption } from "echarts";
import { type FormEvent, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Chart, type ChartSeries } from "@/components/ui/chart";
import { ChoiceGroup } from "@/components/ui/choices";
import { EmptyState } from "@/components/ui/empty-state";
import { NumberField } from "@/components/ui/number-field";
import { type BadgeTone, PrimaryResult, Stats, StatusDot } from "@/components/ui/results";
import { StatusMessage } from "@/components/ui/status-message";
import { cx } from "@/components/ui/styles";
import {
  type CacPaybackScenarioInput,
  type CacPaybackScenarioValues,
  calculateCacPayback,
} from "@/lib/cac-payback-calculator/engine";
import { SAAS_ECONOMICS_CURRENCIES, type SaasEconomicsCurrency } from "@/lib/saas-economics/shared";

type Source = "direct" | "spend";

type Raw = {
  source: Source;
  currency: SaasEconomicsCurrency;
  cac: string;
  acquisitionSpend: string;
  newCustomers: string;
  monthlyArpa: string;
  grossMarginPercent: string;
  monthlyChurnPercent: string;
};

type Field = keyof CacPaybackScenarioInput;
type Errors = Partial<Record<Field | "form", string>>;
type Shown = { currency: SaasEconomicsCurrency; values: CacPaybackScenarioValues };

const EMPTY: Raw = {
  source: "direct",
  currency: "USD",
  cac: "",
  acquisitionSpend: "",
  newCustomers: "",
  monthlyArpa: "",
  grossMarginPercent: "",
  monthlyChurnPercent: "",
};

const SAMPLE: Raw = {
  ...EMPTY,
  cac: "800",
  monthlyArpa: "100",
  grossMarginPercent: "80",
  monthlyChurnPercent: "3",
};

const FIELDS: Field[] = [
  "cac",
  "acquisitionSpend",
  "newCustomers",
  "monthlyArpa",
  "grossMarginPercent",
  "monthlyChurnPercent",
];
const CURRENCY_UNITS = SAAS_ECONOMICS_CURRENCIES.map((value) => ({ value, label: value }));

function money(cents: bigint | number, currency: SaasEconomicsCurrency, digits = 0) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(Number(cents) / 100);
}

const months = (tenths: bigint) => `${(Number(tenths) / 10).toFixed(1)} mo`;

function benchmark(monthsValue: number): { tone: BadgeTone; label: string; text: string } {
  if (monthsValue <= 12)
    return {
      tone: "success",
      label: "Under 12 months",
      text: "Fast. This beats the 12-month line most SMB and self-serve SaaS aim for.",
    };
  if (monthsValue <= 18)
    return {
      tone: "warning",
      label: "12–18 months",
      text: "OK for mid-market deals, slow for self-serve. Price, margin or cheaper channels would pull it under 12.",
    };
  if (monthsValue <= 24)
    return {
      tone: "warning",
      label: "18–24 months",
      text: "Only works with enterprise-style retention. Most customers need to stay well past two years.",
    };
  return {
    tone: "danger",
    label: "Over 24 months",
    text: "Too slow. Cash is tied up for years per customer, and churn can wipe out the return.",
  };
}

function run(raw: Raw): { shown: Shown } | { errors: Errors } {
  const scenario: CacPaybackScenarioInput = {
    cac: raw.cac,
    acquisitionSpend: raw.acquisitionSpend,
    newCustomers: raw.newCustomers,
    monthlyArpa: raw.monthlyArpa,
    grossMarginPercent: raw.grossMarginPercent,
    monthlyChurnPercent: raw.monthlyChurnPercent,
  };
  const result = calculateCacPayback({
    currency: raw.currency,
    cacSource: raw.source,
    compare: false,
    includeChurn: raw.monthlyChurnPercent.trim() !== "",
    baseline: scenario,
    alternative: scenario,
  });
  if (result.status === "valid")
    return { shown: { currency: raw.currency, values: result.values.baseline } };
  const errors: Errors = {};
  for (const [key, message] of Object.entries(result.errors)) {
    const field = key.replace("baseline.", "") as Field;
    if (FIELDS.includes(field)) errors[field] ??= message;
    else errors.form ??= message;
  }
  return { errors };
}

export function CacPaybackCalculatorClient() {
  const [raw, setRaw] = useState<Raw>(EMPTY);
  const [errors, setErrors] = useState<Errors>({});
  const [shown, setShown] = useState<Shown | null>(null);
  const [stale, setStale] = useState(false);

  const dirty = FIELDS.some((key) => raw[key].trim() !== "");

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

  const currencyPicker = {
    onUnitChange: (unit: string) => update({ currency: unit as SaasEconomicsCurrency }),
    unitValue: raw.currency,
    units: CURRENCY_UNITS,
  };

  return (
    <div className="grid gap-10 border-t border-line pt-7 @3xl:grid-cols-[18.5rem_minmax(0,1fr)] @3xl:gap-10">
      <form
        className="flex min-w-0 flex-col gap-3.5 @3xl:border-r @3xl:border-line @3xl:pr-8"
        noValidate
        onSubmit={submit}
      >
        <ChoiceGroup
          choices={[
            { value: "direct", label: "I know my CAC" },
            { value: "spend", label: "Spend ÷ customers" },
          ]}
          hideLabel
          label="CAC source"
          look="segmented"
          onChange={(value) => {
            if (value === "direct" || value === "spend") update({ source: value });
          }}
          value={raw.source}
        />

        {raw.source === "direct" ? (
          <NumberField
            error={errors.cac}
            label="CAC"
            onChange={(event) => update({ cac: event.target.value })}
            placeholder="800"
            value={raw.cac}
            {...currencyPicker}
          />
        ) : (
          <div className="grid grid-cols-[minmax(0,1fr)_6.5rem] gap-2.5">
            <NumberField
              error={errors.acquisitionSpend}
              label="S&M spend"
              onChange={(event) => update({ acquisitionSpend: event.target.value })}
              placeholder="40000"
              value={raw.acquisitionSpend}
              {...currencyPicker}
            />
            <NumberField
              error={errors.newCustomers}
              inputMode="numeric"
              label="Customers"
              onChange={(event) => update({ newCustomers: event.target.value })}
              placeholder="50"
              value={raw.newCustomers}
            />
          </div>
        )}

        <NumberField
          error={errors.monthlyArpa}
          label="Monthly ARPA"
          onChange={(event) => update({ monthlyArpa: event.target.value })}
          placeholder="100"
          unit={raw.currency}
          value={raw.monthlyArpa}
        />
        <div className="grid grid-cols-2 gap-2.5">
          <NumberField
            error={errors.grossMarginPercent}
            label="Gross margin"
            onChange={(event) => update({ grossMarginPercent: event.target.value })}
            placeholder="80"
            unit="%"
            value={raw.grossMarginPercent}
          />
          <NumberField
            error={errors.monthlyChurnPercent}
            hint="Optional"
            label="Churn / mo"
            onChange={(event) => update({ monthlyChurnPercent: event.target.value })}
            placeholder="3"
            unit="%"
            value={raw.monthlyChurnPercent}
          />
        </div>

        {errors.form ? <StatusMessage tone="danger">{errors.form}</StatusMessage> : null}

        <div className="flex items-center gap-2 pt-1">
          <Button className="flex-1" type="submit" variant="primary">
            Calculate payback
          </Button>
          {dirty || shown ? (
            <Button onClick={reset} size="md" type="button" variant="ghost">
              Reset
            </Button>
          ) : null}
        </div>
      </form>

      <section aria-label="CAC payback result" className="min-w-0">
        {stale ? (
          <StatusMessage className="mb-4" tone="neutral">
            Inputs changed. Click Calculate payback to update.
          </StatusMessage>
        ) : null}

        {!shown ? (
          <div className="py-6 @3xl:py-12">
            <EmptyState
              action={
                <Button onClick={trySample} size="sm" variant="secondary">
                  Try $800 CAC, $100 ARPA, 80% margin
                </Button>
              }
              description="Months to earn back CAC on gross margin, with churn and on revenue alone, plus the cash recovery curve for one customer."
              title="Enter CAC, ARPA and margin"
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
  const { currency, values } = shown;
  const straight = values.straightLine;
  const revenue = values.revenueOnly;
  const retention = values.retention;
  const gp = Number(values.monthlyGrossProfitCents);
  const cac = Number(values.cacCents);
  const churn =
    values.monthlyChurnHundredths === null ? null : Number(values.monthlyChurnHundredths) / 10000;

  const format = useMemo(
    () => (value: number) =>
      new Intl.NumberFormat("en-US", {
        style: "currency",
        currency,
        notation: Math.abs(value) >= 10000 ? "compact" : "standard",
        maximumFractionDigits: 0,
      }).format(value),
    [currency],
  );

  const chart = useMemo(() => {
    if (straight.kind !== "finite") return null;
    const recovered =
      retention?.kind === "finite"
        ? Number(retention.recoveryMonth)
        : Number(straight.recoveryMonth);
    const horizon = Math.min(36, Math.max(24, Math.ceil(recovered * 1.5)));
    const labels = Array.from({ length: horizon + 1 }, (_, month) =>
      month === 0 ? "Now" : `Mo ${month}`,
    );
    const perMonth = gp / 100;
    const series: ChartSeries[] = [
      {
        name: "Gross profit recovered",
        values: labels.map((_, month) => Math.round(perMonth * month)),
      },
    ];
    if (churn !== null && churn > 0) {
      series.push({
        name: "With churn",
        values: labels.map((_, month) =>
          Math.round((perMonth * (1 - (1 - churn) ** month)) / churn),
        ),
      });
    }
    series.push({ name: "CAC to earn back", values: labels.map(() => cac / 100) });
    const option: EChartsOption = {
      series: series.map((item, index) => ({
        name: item.name,
        type: "line",
        data: item.values,
        smooth: index === series.length - 1 ? false : 0.25,
        showSymbol: false,
        lineStyle: index === series.length - 1 ? { type: "dashed", width: 1.5 } : { width: 2 },
      })),
    };
    return { labels, series, option, horizon };
  }, [straight, retention, gp, cac, churn]);

  const headline = straight.kind === "finite" ? Number(straight.tenths) / 10 : null;
  const mark = headline !== null ? benchmark(headline) : null;

  const marginPenalty =
    straight.kind === "finite" && revenue.kind === "finite"
      ? Number(straight.tenths - revenue.tenths) / 10
      : null;

  const problem =
    straight.kind === "zeroAcquisitionCost"
      ? "CAC is 0, so there is nothing to earn back."
      : straight.kind === "never"
        ? straight.reason === "negativeGrossProfit"
          ? "Gross margin is negative, so each customer loses money every month. CAC never comes back."
          : "Gross profit per month is 0, so CAC never comes back."
        : retention?.kind === "never" && retention.reason === "churnLimit"
          ? `With this churn, a customer brings in ${money(retention.lifetimeGrossProfitCents, currency)} of gross profit over their whole life. That is less than the ${money(cac, currency)} CAC, so the average customer never pays back.`
          : retention?.kind === "beyondHorizon"
            ? "With churn, payback takes longer than 50 years."
            : null;

  return (
    <div className={cx("flex flex-col gap-6 transition-opacity", stale && "opacity-60")}>
      <PrimaryResult
        label="CAC payback on gross margin"
        lead={
          straight.kind === "finite"
            ? `${money(gp, currency, 2)} of gross profit a month earns back ${money(cac, currency)} of CAC.`
            : undefined
        }
        tone={mark?.tone ?? "danger"}
        unit={straight.kind === "finite" ? "months" : undefined}
        value={
          straight.kind === "finite"
            ? (Number(straight.tenths) / 10).toFixed(1)
            : straight.kind === "zeroAcquisitionCost"
              ? "0"
              : "Never"
        }
      />

      <Stats
        items={[
          {
            label: "With churn",
            value:
              retention === null
                ? "—"
                : retention.kind === "finite"
                  ? `Month ${retention.recoveryMonth}`
                  : retention.kind === "zeroAcquisitionCost"
                    ? "—"
                    : "Never",
            note: retention === null ? "Add churn to see" : "Average customer, cash basis",
          },
          {
            label: "Revenue only",
            value: revenue.kind === "finite" ? months(revenue.tenths) : "—",
            note: "Ignores cost of service",
          },
          {
            label: "Gross profit / mo",
            value: money(gp, currency, 2),
            note: `${(Number(values.grossMarginHundredths) / 100).toFixed(0)}% of ${money(values.monthlyArpaCents, currency, 2)}`,
          },
          {
            label: "Margin penalty",
            value: marginPenalty === null ? "—" : `+${marginPenalty.toFixed(1)} mo`,
            note: "Vs revenue-only payback",
          },
        ]}
      />

      {problem ? <StatusMessage tone="danger">{problem}</StatusMessage> : null}

      {chart ? (
        <div className="flex flex-col gap-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-sm text-muted">
              Cash recovered per customer (Now → Mo {chart.horizon})
            </span>
            {mark ? <StatusDot tone={mark.tone}>{mark.label}</StatusDot> : null}
          </div>
          <Chart
            format={format}
            height={240}
            label={`Cumulative gross profit per customer against the ${money(cac, currency)} CAC over ${chart.horizon} months`}
            labels={chart.labels}
            option={chart.option}
            series={chart.series}
            type="line"
          />
        </div>
      ) : null}

      {mark ? (
        <StatusMessage
          tone={mark.tone === "danger" ? "danger" : mark.tone === "success" ? "success" : "warning"}
        >
          {mark.text}
        </StatusMessage>
      ) : null}
    </div>
  );
}
