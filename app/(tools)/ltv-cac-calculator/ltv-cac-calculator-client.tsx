"use client";

import { type FormEvent, useState } from "react";
import { Button } from "@/components/ui/button";
import { ChoiceGroup } from "@/components/ui/choices";
import { EmptyState } from "@/components/ui/empty-state";
import { MatrixGrid, type MatrixGridCell } from "@/components/ui/matrix-grid";
import { type MeterTone, ProgressBar } from "@/components/ui/meter";
import { NumberField } from "@/components/ui/number-field";
import { type BadgeTone, PrimaryResult, Stats } from "@/components/ui/results";
import { StatusMessage } from "@/components/ui/status-message";
import { cx } from "@/components/ui/styles";
import {
  calculateLtvCac,
  type LtvCacRatio,
  type LtvCacScenarioInput,
  type LtvCacScenarioValues,
} from "@/lib/ltv-cac-calculator/engine";
import { SAAS_ECONOMICS_CURRENCIES, type SaasEconomicsCurrency } from "@/lib/saas-economics/shared";

type Mode = "model" | "direct";

type Raw = {
  mode: Mode;
  currency: SaasEconomicsCurrency;
  arpa: string;
  grossMarginPercent: string;
  churnPercent: string;
  ltv: string;
  cac: string;
};

type Field = "arpa" | "grossMarginPercent" | "churnPercent" | "ltv" | "cac";
type Errors = Partial<Record<Field | "form", string>>;

type Shown = {
  mode: Mode;
  currency: SaasEconomicsCurrency;
  base: LtvCacScenarioValues;
  grid: MatrixGridCell[];
  gridLabel: string;
};

const EMPTY: Raw = {
  mode: "model",
  currency: "USD",
  arpa: "",
  grossMarginPercent: "",
  churnPercent: "",
  ltv: "",
  cac: "",
};

const SAMPLE: Raw = {
  mode: "model",
  currency: "USD",
  arpa: "89",
  grossMarginPercent: "80",
  churnPercent: "2.5",
  ltv: "",
  cac: "750",
};

const FIELDS: Field[] = ["arpa", "grossMarginPercent", "churnPercent", "ltv", "cac"];
const CURRENCY_UNITS = SAAS_ECONOMICS_CURRENCIES.map((value) => ({ value, label: value }));

function money(cents: bigint | number, currency: SaasEconomicsCurrency, digits = 0) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(Number(cents) / 100);
}

/** Cents or hundredths to the "12.34" form the engine parses. */
const decimalText = (value: bigint) => `${value / 100n}.${String(value % 100n).padStart(2, "0")}`;

const pct = (hundredths: bigint) =>
  `${(Number(hundredths) / 100).toFixed(2).replace(/\.?0+$/, "")}%`;

const scale = (value: bigint, factor: bigint) => (value * factor + 50n) / 100n;

type Zone = { name: string; tone: BadgeTone; meter: MeterTone; note: string };

function zoneOf(ratio: number): Zone {
  if (ratio < 1)
    return {
      name: "Underwater",
      tone: "danger",
      meter: "danger",
      note: "Each customer costs more to win than they earn back.",
    };
  if (ratio < 3)
    return {
      name: "Tight",
      tone: "warning",
      meter: "warning",
      note: "You make money, but there is little room for churn or rising ad costs.",
    };
  if (ratio <= 5)
    return {
      name: "Healthy",
      tone: "success",
      meter: "success",
      note: "Each customer pays back acquisition with room to spare.",
    };
  return {
    name: "Under-investing",
    tone: "accent",
    meter: "accent",
    note: "Very efficient. You can likely spend more to grow faster.",
  };
}

function ratioText(ratio: LtvCacRatio) {
  return ratio.kind === "finite" ? `${(Number(ratio.hundredths) / 100).toFixed(2)}×` : "—";
}

function scenarioInput(raw: Raw): LtvCacScenarioInput {
  return {
    arpa: raw.arpa,
    grossMarginPercent: raw.grossMarginPercent,
    churnPercent: raw.churnPercent,
    ltv: raw.ltv,
    cac: raw.cac,
    acquisitionSpend: "",
    newCustomers: "",
    cacScope: "allAcquisition",
  };
}

function engine(raw: Raw, input: LtvCacScenarioInput) {
  return calculateLtvCac({
    currency: raw.currency,
    ltvSource: raw.mode,
    cacSource: "direct",
    basis: "month",
    compare: false,
    baseline: input,
    alternative: input,
  });
}

function cell(
  raw: Raw,
  input: LtvCacScenarioInput,
  highlight: boolean,
  key: string,
): MatrixGridCell {
  const result = engine(raw, input);
  const ratio = result.status === "valid" ? result.values.baseline.ratio : null;
  if (ratio?.kind !== "finite") return { key, label: "", value: "—", highlight };
  const value = Number(ratio.hundredths) / 100;
  return {
    key,
    label: highlight ? "Now" : "",
    value: `${value.toFixed(1)}×`,
    tone: zoneOf(value).tone,
    highlight,
  };
}

function run(raw: Raw): { shown: Shown } | { errors: Errors } {
  const input = scenarioInput(raw);
  const result = engine(raw, input);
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
  const cac = base.cac.cents;
  const cacSteps = [scale(cac, 80n), cac, scale(cac, 125n)];
  const cells: MatrixGridCell[] = [];

  if (base.ltv.source === "model") {
    const churn = base.ltv.churnHundredths;
    const churnSteps = [scale(churn, 60n), churn, scale(churn, 160n)].map((value) =>
      value > 10000n ? 10000n : value,
    );
    cells.push(
      { key: "corner", label: "Churn ↓ · CAC →", highlight: true },
      ...cacSteps.map((step, index) => ({
        key: `cac-${index}`,
        label: index === 1 ? `${money(step, raw.currency)} now` : money(step, raw.currency),
        highlight: true,
      })),
    );
    churnSteps.forEach((churnStep, row) => {
      cells.push({
        key: `churn-${row}`,
        label: row === 1 ? `${pct(churnStep)} now` : pct(churnStep),
        highlight: true,
      });
      cacSteps.forEach((cacStep, column) => {
        cells.push(
          cell(
            raw,
            { ...input, churnPercent: decimalText(churnStep), cac: decimalText(cacStep) },
            row === 1 && column === 1,
            `r${row}c${column}`,
          ),
        );
      });
    });
    return {
      shown: {
        mode: raw.mode,
        currency: raw.currency,
        base,
        grid: cells,
        gridLabel: "If churn or CAC moves",
      },
    };
  }

  const ltv = base.ltv.value.cents;
  const ltvSteps = [scale(ltv, 80n), ltv, scale(ltv, 120n)];
  cells.push(
    { key: "corner", label: "LTV ↓ · CAC →", highlight: true },
    ...cacSteps.map((step, index) => ({
      key: `cac-${index}`,
      label: index === 1 ? `${money(step, raw.currency)} now` : money(step, raw.currency),
      highlight: true,
    })),
  );
  ltvSteps.forEach((ltvStep, row) => {
    cells.push({
      key: `ltv-${row}`,
      label: row === 1 ? `${money(ltvStep, raw.currency)} now` : money(ltvStep, raw.currency),
      highlight: true,
    });
    cacSteps.forEach((cacStep, column) => {
      cells.push(
        cell(
          raw,
          { ...input, ltv: decimalText(ltvStep), cac: decimalText(cacStep) },
          row === 1 && column === 1,
          `r${row}c${column}`,
        ),
      );
    });
  });
  return {
    shown: {
      mode: raw.mode,
      currency: raw.currency,
      base,
      grid: cells,
      gridLabel: "If LTV or CAC moves 20%",
    },
  };
}

export function LtvCacCalculatorClient() {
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

  return (
    <div className="grid gap-10 border-t border-line pt-7 @3xl:grid-cols-[18.5rem_minmax(0,1fr)] @3xl:gap-10">
      <form
        className="flex min-w-0 flex-col gap-3.5 @3xl:border-r @3xl:border-line @3xl:pr-8"
        noValidate
        onSubmit={submit}
      >
        <ChoiceGroup
          choices={[
            { value: "model", label: "Model LTV" },
            { value: "direct", label: "I know my LTV" },
          ]}
          hideLabel
          label="LTV source"
          look="segmented"
          onChange={(value) => {
            if (value === "model" || value === "direct") update({ mode: value });
          }}
          value={raw.mode}
        />

        {raw.mode === "model" ? (
          <>
            <NumberField
              error={errors.arpa}
              label="Monthly ARPA"
              onChange={(event) => update({ arpa: event.target.value })}
              onUnitChange={(unit) => update({ currency: unit as SaasEconomicsCurrency })}
              placeholder="89"
              unitValue={raw.currency}
              units={CURRENCY_UNITS}
              value={raw.arpa}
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
                error={errors.churnPercent}
                label="Churn / mo"
                onChange={(event) => update({ churnPercent: event.target.value })}
                placeholder="2.5"
                unit="%"
                value={raw.churnPercent}
              />
            </div>
          </>
        ) : (
          <NumberField
            error={errors.ltv}
            hint="Gross-profit LTV per customer"
            label="Customer LTV"
            onChange={(event) => update({ ltv: event.target.value })}
            onUnitChange={(unit) => update({ currency: unit as SaasEconomicsCurrency })}
            placeholder="2848"
            unitValue={raw.currency}
            units={CURRENCY_UNITS}
            value={raw.ltv}
          />
        )}

        <NumberField
          error={errors.cac}
          label="CAC"
          onChange={(event) => update({ cac: event.target.value })}
          placeholder="750"
          unit={raw.currency}
          value={raw.cac}
        />

        {errors.form ? <StatusMessage tone="danger">{errors.form}</StatusMessage> : null}

        <div className="flex items-center gap-2 pt-1">
          <Button className="flex-1" type="submit" variant="primary">
            Calculate ratio
          </Button>
          {dirty || shown ? (
            <Button onClick={reset} size="md" type="button" variant="ghost">
              Reset
            </Button>
          ) : null}
        </div>
      </form>

      <section aria-label="LTV to CAC result" className="min-w-0">
        {stale ? (
          <StatusMessage className="mb-4" tone="neutral">
            Inputs changed. Click Calculate ratio to update.
          </StatusMessage>
        ) : null}

        {!shown ? (
          <div className="py-6 @3xl:py-12">
            <EmptyState
              action={
                <Button onClick={trySample} size="sm" variant="secondary">
                  Try $89 ARPA, 2.5% churn, $750 CAC
                </Button>
              }
              description="Your LTV:CAC ratio and zone, payback months, profit per customer, and a churn × CAC grid that shows how fast the ratio moves."
              title="Enter your LTV inputs and CAC"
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
  const { base, currency } = shown;
  const ratio = base.ratio;
  const value = ratio.kind === "finite" ? Number(ratio.hundredths) / 100 : null;
  const zone = value !== null ? zoneOf(value) : null;
  const ltvCents = base.ltv.value === null ? null : Number(base.ltv.value.cents);
  const cacCents = Number(base.cac.cents);
  const payback = base.payback;

  const problem =
    ratio.kind === "zeroAcquisitionCost"
      ? "CAC is 0, so there is no ratio. Every customer is free to win."
      : ratio.kind === "ltvNotEstimable"
        ? "With 0% churn, LTV has no end, so the ratio has no top. Use your real churn."
        : ratio.kind === "negativeLtv"
          ? "Gross margin is negative, so each customer loses money before CAC."
          : null;

  return (
    <div className={cx("flex flex-col gap-6 transition-opacity", stale && "opacity-60")}>
      <PrimaryResult
        label="LTV:CAC ratio"
        lead={
          zone && value !== null
            ? `${zone.name}. ${zone.note} You get ${money(Math.round(value * 100), currency, 2)} of gross profit back for every ${money(100, currency)} of CAC.`
            : undefined
        }
        tone={zone?.tone ?? "neutral"}
        value={ratioText(ratio)}
      />

      {problem ? <StatusMessage tone="warning">{problem}</StatusMessage> : null}

      {value !== null && zone ? (
        <div className="flex flex-col gap-1.5">
          <ProgressBar
            label="Where you sit on the 0–6× scale"
            max={6}
            tone={zone.meter}
            value={Math.min(6, value)}
            valueText={`${value.toFixed(1)}× · ${zone.name}`}
          />
          <div
            aria-hidden
            className="tabular grid grid-cols-[1fr_2fr_2fr_1fr] font-mono text-[0.6875rem] text-faint"
          >
            <span>&lt;1× under</span>
            <span className="border-l border-line pl-1.5">1–3× tight</span>
            <span className="border-l border-line pl-1.5">3–5× healthy</span>
            <span className="border-l border-line pl-1.5">5×+</span>
          </div>
        </div>
      ) : null}

      <Stats
        items={[
          {
            label: "LTV",
            value: ltvCents === null ? "No limit" : money(ltvCents, currency),
            note: "Gross profit per customer",
          },
          { label: "CAC", value: money(cacCents, currency), note: "To win one customer" },
          {
            label: "CAC payback",
            value:
              payback?.kind === "finite"
                ? `${(Number(payback.tenths) / 10).toFixed(1)} mo`
                : payback?.kind === "never"
                  ? "Never"
                  : "—",
            note: payback ? "On gross margin" : "Needs ARPA & margin",
          },
          {
            label: "Profit / customer",
            value:
              ltvCents === null ? (
                "—"
              ) : (
                <span className={ltvCents - cacCents < 0 ? "text-danger" : "text-success"}>
                  {money(ltvCents - cacCents, currency)}
                </span>
              ),
            note: "LTV − CAC",
          },
          {
            label: "Max CAC at 3×",
            value: ltvCents === null ? "—" : money(Math.round(ltvCents / 3), currency),
            note: "Before you drop to tight",
          },
        ]}
      />

      <div className="flex flex-col gap-3">
        <h3 className="text-sm text-muted">{shown.gridLabel}</h3>
        <MatrixGrid cells={shown.grid} columns={4} minWidth="6rem" />
      </div>
    </div>
  );
}
