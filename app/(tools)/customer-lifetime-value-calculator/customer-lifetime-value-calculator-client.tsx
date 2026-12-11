"use client";

import { type FormEvent, useState } from "react";
import { BarList } from "@/components/ui/bars";
import { Button } from "@/components/ui/button";
import { DataTable } from "@/components/ui/data-table";
import { EmptyState } from "@/components/ui/empty-state";
import { NumberField } from "@/components/ui/number-field";
import { PrimaryResult, Stats } from "@/components/ui/results";
import { StatusMessage } from "@/components/ui/status-message";
import { cx } from "@/components/ui/styles";
import {
  type CustomerLtvScenarioInput,
  type CustomerLtvScenarioValues,
  calculateCustomerLifetimeValue,
} from "@/lib/customer-lifetime-value-calculator/engine";
import { SAAS_ECONOMICS_CURRENCIES, type SaasEconomicsCurrency } from "@/lib/saas-economics/shared";

type Raw = {
  currency: SaasEconomicsCurrency;
  arpa: string;
  grossMarginPercent: string;
  churnPercent: string;
};

type Field = Exclude<keyof Raw, "currency">;
type Errors = Partial<Record<Field | "form", string>>;

type Lever = {
  key: string;
  lever: string;
  ltv: number | null;
  gain: number | null;
  lift: number | null;
};

type Shown = {
  currency: SaasEconomicsCurrency;
  base: CustomerLtvScenarioValues;
  levers: Lever[];
};

const EMPTY: Raw = { currency: "USD", arpa: "", grossMarginPercent: "", churnPercent: "" };
const SAMPLE: Raw = { currency: "USD", arpa: "89", grossMarginPercent: "80", churnPercent: "3" };
const FIELDS: Field[] = ["arpa", "grossMarginPercent", "churnPercent"];
const CURRENCY_UNITS = SAAS_ECONOMICS_CURRENCIES.map((value) => ({ value, label: value }));

function money(cents: bigint | number, currency: SaasEconomicsCurrency, digits = 0) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(Number(cents) / 100);
}

const signedMoney = (cents: number, currency: SaasEconomicsCurrency) =>
  `${cents >= 0 ? "+" : "−"}${money(Math.abs(cents), currency)}`;

const percent = (hundredths: bigint) =>
  `${(Number(hundredths) / 100).toFixed(2).replace(/\.?0+$/, "")}%`;

/** Cents to the "12.34" form the engine parses. */
const centsText = (cents: bigint) => `${cents / 100n}.${String(cents % 100n).padStart(2, "0")}`;

function scenario(currency: SaasEconomicsCurrency, input: CustomerLtvScenarioInput) {
  return calculateCustomerLifetimeValue({
    currency,
    basis: "month",
    compare: false,
    baseline: input,
    alternative: input,
  });
}

function ltvCents(values: CustomerLtvScenarioValues) {
  return values.estimate.kind === "finite" ? Number(values.estimate.grossProfit.cents) : null;
}

function run(raw: Raw): { shown: Shown } | { errors: Errors } {
  const input = {
    arpa: raw.arpa,
    grossMarginPercent: raw.grossMarginPercent,
    churnPercent: raw.churnPercent,
  };
  const result = scenario(raw.currency, input);
  if (result.status === "invalid") {
    const errors: Errors = {};
    for (const [key, message] of Object.entries(result.errors)) {
      const field = key.replace("baseline.", "") as Field;
      if (FIELDS.includes(field)) errors[field] ??= message;
      else errors.form ??= message;
    }
    return { errors };
  }
  const base = result.values.baseline;
  const baseLtv = ltvCents(base);

  // Price lever: +10% ARPA, rounded to the cent.
  const raisedArpa = (base.arpaCents * 110n + 50n) / 100n;
  // Churn lever: one point lower, or half when churn is already 1% or less (skip when <= 0.01%).
  const cutChurn =
    base.churnHundredths > 100n ? base.churnHundredths - 100n : base.churnHundredths / 2n;
  const leverRows: { key: string; lever: string; input: CustomerLtvScenarioInput }[] = [
    {
      key: "price",
      lever: `Raise price 10% (${money(raisedArpa, raw.currency, 2)})`,
      input: { ...input, arpa: centsText(raisedArpa) },
    },
    ...(base.churnHundredths > 1n
      ? [
          {
            key: "churn",
            lever: `Cut churn to ${percent(cutChurn)}`,
            input: { ...input, churnPercent: centsText(cutChurn) },
          },
        ]
      : []),
  ];

  const levers: Lever[] = [
    { key: "base", lever: "Today", ltv: baseLtv, gain: null, lift: null },
    ...leverRows.map((row) => {
      const next = scenario(raw.currency, row.input);
      const ltv = next.status === "valid" ? ltvCents(next.values.baseline) : null;
      const gain = ltv !== null && baseLtv !== null ? ltv - baseLtv : null;
      return {
        key: row.key,
        lever: row.lever,
        ltv,
        gain,
        lift: gain !== null && baseLtv !== null && baseLtv > 0 ? gain / baseLtv : null,
      };
    }),
  ];
  return { shown: { currency: raw.currency, base, levers } };
}

export function CustomerLifetimeValueCalculatorClient() {
  const [raw, setRaw] = useState<Raw>(EMPTY);
  const [errors, setErrors] = useState<Errors>({});
  const [shown, setShown] = useState<Shown | null>(null);
  const [stale, setStale] = useState(false);

  const dirty = FIELDS.some((key) => raw[key].trim() !== "");

  function update(key: keyof Raw, value: string) {
    setRaw((current) => ({ ...current, [key]: value }));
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
          error={errors.arpa}
          hint="Average revenue per account, per month"
          label="Monthly ARPA"
          onChange={(event) => update("arpa", event.target.value)}
          onUnitChange={(unit) => update("currency", unit)}
          placeholder="89"
          unitValue={raw.currency}
          units={CURRENCY_UNITS}
          value={raw.arpa}
        />
        <div className="grid grid-cols-2 gap-2.5">
          <NumberField
            error={errors.grossMarginPercent}
            label="Gross margin"
            onChange={(event) => update("grossMarginPercent", event.target.value)}
            placeholder="80"
            unit="%"
            value={raw.grossMarginPercent}
          />
          <NumberField
            error={errors.churnPercent}
            label="Churn / mo"
            onChange={(event) => update("churnPercent", event.target.value)}
            placeholder="3"
            unit="%"
            value={raw.churnPercent}
          />
        </div>

        {errors.form ? <StatusMessage tone="danger">{errors.form}</StatusMessage> : null}

        <div className="flex items-center gap-2 pt-1">
          <Button className="flex-1" type="submit" variant="primary">
            Calculate LTV
          </Button>
          {dirty || shown ? (
            <Button onClick={reset} size="md" type="button" variant="ghost">
              Reset
            </Button>
          ) : null}
        </div>
      </form>

      <section aria-label="Customer lifetime value result" className="min-w-0">
        {stale ? (
          <StatusMessage className="mb-4" tone="neutral">
            Inputs changed. Click Calculate LTV to update.
          </StatusMessage>
        ) : null}

        {!shown ? (
          <div className="py-6 @3xl:py-12">
            <EmptyState
              action={
                <Button onClick={trySample} size="sm" variant="secondary">
                  Try $89 ARPA, 80% margin, 3% churn
                </Button>
              }
              description="Gross-profit LTV, revenue LTV, average lifespan, the cash you collect by month 12, 24 and 36, and which lever grows LTV more."
              title="Enter ARPA, margin and churn"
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
  const { currency, base, levers } = shown;
  const finite = base.estimate.kind === "finite" ? base.estimate : null;
  const ltv = finite ? Number(finite.grossProfit.cents) : null;
  const revenue = finite ? Number(finite.revenue.cents) : null;
  const negative = base.grossProfitSign === "negative";

  const rows = base.checkpoints
    .filter((point) => point.periods <= 36)
    .map((point) => ({
      label: `By month ${point.periods}`,
      value: Math.max(0, Number(point.grossProfit.cents)),
      display: `${money(point.grossProfit.cents, currency)}${
        point.shareOfLtv ? ` · ${(Number(point.shareOfLtv.tenths) / 10).toFixed(0)}%` : ""
      }`,
    }));
  if (ltv !== null)
    rows.push({ label: "Full lifetime", value: Math.max(0, ltv), display: money(ltv, currency) });

  return (
    <div className={cx("flex flex-col gap-6 transition-opacity", stale && "opacity-60")}>
      <PrimaryResult
        label="Gross-profit LTV"
        lead={
          finite
            ? `(${money(base.arpaCents, currency, 2)} × ${percent(base.grossMarginHundredths)} margin) ÷ ${percent(base.churnHundredths)} churn. A customer stays ${(Number(finite.lifetimeTenths) / 10).toFixed(1)} months on average.`
            : "With 0% churn no customer ever leaves, so lifetime value has no end."
        }
        tone={negative ? "danger" : "accent"}
        value={ltv !== null ? money(ltv, currency) : "No limit"}
      />

      <Stats
        items={[
          {
            label: "Revenue LTV",
            value: revenue !== null ? money(revenue, currency) : "—",
            note: "Before cost of service",
          },
          {
            label: "Avg lifespan",
            value: finite ? `${(Number(finite.lifetimeTenths) / 10).toFixed(1)} mo` : "—",
            note: "1 ÷ monthly churn",
          },
          {
            label: "Gross profit / mo",
            value: money(base.periodGrossProfit.cents, currency, 2),
            note: "Per customer",
          },
          {
            label: "Margin drag",
            value: revenue !== null && ltv !== null ? money(revenue - ltv, currency) : "—",
            note: "Lost to cost of service",
          },
        ]}
      />

      {negative ? (
        <StatusMessage tone="danger">
          Each customer costs more to serve than they pay, so every month they stay loses money.
        </StatusMessage>
      ) : base.estimate.kind === "notEstimable" ? (
        <StatusMessage tone="warning">
          Use your real monthly churn. Even 0.5% gives a number you can plan with.
        </StatusMessage>
      ) : null}

      <div className="flex flex-col gap-3">
        <h3 className="text-sm text-muted">Cash you actually collect per customer</h3>
        <BarList look="fill" max={Math.max(1, ...rows.map((row) => row.value))} rows={rows} />
      </div>

      <DataTable
        columns={[
          { key: "lever", label: "Lever" },
          {
            key: "ltv",
            label: "New LTV",
            type: "number",
            value: (row: Lever) => row.ltv ?? 0,
            render: (row: Lever) => (row.ltv === null ? "No limit" : money(row.ltv, currency)),
          },
          {
            key: "gain",
            label: "LTV gain",
            type: "number",
            value: (row: Lever) => row.gain ?? 0,
            render: (row: Lever) => (row.gain === null ? "—" : signedMoney(row.gain, currency)),
          },
          {
            key: "lift",
            label: "Lift",
            type: "number",
            value: (row: Lever) => row.lift ?? 0,
            render: (row: Lever) =>
              row.lift === null
                ? "—"
                : `${row.lift >= 0 ? "+" : "−"}${Math.abs(row.lift * 100).toFixed(1)}%`,
          },
        ]}
        label="Price versus churn levers"
        rowKey="key"
        rows={levers}
      />
    </div>
  );
}
