"use client";

import type { EChartsOption } from "echarts";
import { type FormEvent, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Chart, type ChartSeries } from "@/components/ui/chart";
import { Disclosure } from "@/components/ui/disclosure";
import { EmptyState } from "@/components/ui/empty-state";
import { SplitBar } from "@/components/ui/meter";
import { NumberField } from "@/components/ui/number-field";
import { Stats, StatusDot } from "@/components/ui/results";
import { Select } from "@/components/ui/select";
import { StatusMessage } from "@/components/ui/status-message";
import { cx } from "@/components/ui/styles";
import {
  calculateStorageGrowthPlan,
  capacityNumber,
  formatCapacity,
  type StorageGrowthCurrency,
  type StorageGrowthInput,
  type StorageGrowthLayout,
  type StorageGrowthValues,
} from "@/lib/storage/storage-growth";

type Raw = {
  currentData: string;
  annualGrowth: string;
  horizonYears: string;
  driveCount: string;
  driveSize: string;
  layout: string;
  drivePrice: string;
  enclosureCost: string;
  averagePowerWatts: string;
  electricityRate: string;
  backupAnnualBudget: string;
  cloudRate: string;
  currency: StorageGrowthCurrency;
};

type Errors = Partial<Record<keyof Raw, string>>;

/** The share of usable space we keep free; the plan treats 80% full as the safe ceiling. */
const RESERVE_PERCENT = "20";

const EMPTY: Raw = {
  currentData: "",
  annualGrowth: "",
  horizonYears: "",
  driveCount: "",
  driveSize: "",
  layout: "",
  drivePrice: "",
  enclosureCost: "",
  averagePowerWatts: "",
  electricityRate: "",
  backupAnnualBudget: "",
  cloudRate: "",
  currency: "USD",
};

const SAMPLE: Raw = {
  currentData: "10",
  annualGrowth: "25",
  horizonYears: "5",
  driveCount: "6",
  driveSize: "12",
  layout: "dual-parity",
  drivePrice: "200",
  enclosureCost: "400",
  averagePowerWatts: "60",
  electricityRate: "0.15",
  backupAnnualBudget: "",
  cloudRate: "6",
  currency: "USD",
};

const LAYOUTS: { value: StorageGrowthLayout; label: string }[] = [
  { value: "mirror", label: "Mirrors" },
  { value: "single-parity", label: "Single parity" },
  { value: "dual-parity", label: "Dual parity" },
];

const CURRENCIES: { value: StorageGrowthCurrency; label: string }[] = [
  { value: "USD", label: "USD" },
  { value: "EUR", label: "EUR" },
  { value: "GBP", label: "GBP" },
  { value: "INR", label: "INR" },
];

const COST_KEYS: (keyof Raw)[] = [
  "drivePrice",
  "enclosureCost",
  "averagePowerWatts",
  "electricityRate",
  "backupAnnualBudget",
  "cloudRate",
];

function engineInput(raw: Raw): StorageGrowthInput {
  const orZero = (value: string) => value.trim() || "0";
  return {
    currentData: raw.currentData.trim(),
    annualGrowth: raw.annualGrowth.trim(),
    horizonYears: raw.horizonYears.trim(),
    reserve: RESERVE_PERCENT,
    layout: raw.layout as StorageGrowthLayout,
    driveCount: raw.driveCount.trim(),
    driveSize: raw.driveSize.trim(),
    drivePrice: orZero(raw.drivePrice),
    enclosureCost: orZero(raw.enclosureCost),
    averagePowerWatts: orZero(raw.averagePowerWatts),
    hoursPerDay: "24",
    electricityRate: orZero(raw.electricityRate),
    replacementReserve: "0",
    backupAnnualBudget: orZero(raw.backupAnnualBudget),
    currency: raw.currency,
    displayUnit: "TB",
  };
}

function parseCloudRate(value: string): number | null | "invalid" {
  const trimmed = value.trim();
  if (!trimmed) return null;
  const parsed = Number(trimmed);
  return Number.isFinite(parsed) && parsed > 0 && parsed <= 10_000 ? parsed : "invalid";
}

function money(amount: number, currency: StorageGrowthCurrency, digits = 0) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(amount);
}

const tb = (value: number) => `${value.toFixed(value < 10 ? 1 : 0)} TB`;

/** First month where paying a cloud provider for the same growing data costs more in total. */
function breakEvenMonth(values: StorageGrowthValues, cloudRate: number): number | null {
  const months = values.input.horizonYears * 12;
  const upfront = Number(values.costs.hardwareMinor) / 100;
  const running =
    Number(values.costs.powerMinor + values.costs.replacementMinor + values.costs.backupMinor) /
    100 /
    months;
  const start = capacityNumber(values.demandBytes[0] ?? 0n, "TB");
  const growth = 1 + values.input.annualGrowthBasisPoints / 10_000;
  let cloud = 0;
  for (let month = 1; month <= months; month += 1) {
    cloud += start * growth ** (month / 12) * cloudRate;
    if (cloud >= upfront + running * month) return month;
  }
  return null;
}

type Shown = { raw: Raw; values: StorageGrowthValues; cloudRate: number | null };

function run(raw: Raw): { shown: Shown } | { errors: Errors } {
  const result = calculateStorageGrowthPlan(engineInput(raw));
  const cloudRate = parseCloudRate(raw.cloudRate);
  const errors: Errors = {};
  if (result.status === "invalid") {
    for (const issue of result.issues) {
      if (issue.field in EMPTY && !errors[issue.field as keyof Raw]) {
        errors[issue.field as keyof Raw] = issue.message;
      }
    }
    if (!raw.layout) errors.layout = "Choose a layout.";
  }
  if (cloudRate === "invalid") errors.cloudRate = "Use a positive rate.";
  if (result.status === "invalid" || cloudRate === "invalid") return { errors };
  return { shown: { raw, values: result.values, cloudRate } };
}

const formatTb = (value: number) => tb(value);

export function StorageGrowthPlannerClient() {
  const [raw, setRaw] = useState<Raw>(EMPTY);
  const [errors, setErrors] = useState<Errors>({});
  const [shown, setShown] = useState<Shown | null>(null);
  const [stale, setStale] = useState(false);
  const [costsOpenKey, setCostsOpenKey] = useState(0);

  const dirty = (Object.keys(EMPTY) as (keyof Raw)[]).some(
    (key) => key !== "currency" && raw[key].trim() !== "",
  );

  function update(key: keyof Raw, value: string) {
    setRaw((current) => ({ ...current, [key]: value }));
    if (shown) setStale(true);
  }

  function calculate(next: Raw) {
    const outcome = run(next);
    if ("errors" in outcome) {
      setErrors(outcome.errors);
      // Open the cost section when one of its fields has the error.
      if (COST_KEYS.some((key) => outcome.errors[key])) setCostsOpenKey((key) => key + 1);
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

  const currency = raw.currency;

  return (
    <div className="grid gap-10 border-t border-line pt-7 @3xl:grid-cols-[18.5rem_minmax(0,1fr)] @3xl:gap-10">
      <form
        className="flex min-w-0 flex-col gap-3.5 @3xl:border-r @3xl:border-line @3xl:pr-8"
        noValidate
        onSubmit={submit}
      >
        <div className="grid grid-cols-2 gap-2.5">
          <NumberField
            error={errors.currentData}
            label="Current data"
            onChange={(event) => update("currentData", event.target.value)}
            placeholder="10"
            unit="TB"
            value={raw.currentData}
          />
          <NumberField
            error={errors.annualGrowth}
            label="Growth / yr"
            onChange={(event) => update("annualGrowth", event.target.value)}
            placeholder="25"
            unit="%"
            value={raw.annualGrowth}
          />
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <NumberField
            error={errors.driveCount}
            inputMode="numeric"
            label="Drives"
            onChange={(event) => update("driveCount", event.target.value)}
            placeholder="6"
            value={raw.driveCount}
          />
          <NumberField
            error={errors.driveSize}
            label="Size"
            onChange={(event) => update("driveSize", event.target.value)}
            placeholder="12"
            unit="TB"
            value={raw.driveSize}
          />
        </div>

        <Select
          error={errors.layout}
          label="Layout"
          onChange={(value) => update("layout", value ?? "")}
          options={LAYOUTS}
          placeholder="Choose layout"
          value={raw.layout || null}
        />

        <NumberField
          error={errors.horizonYears}
          inputMode="numeric"
          label="Horizon"
          onChange={(event) => update("horizonYears", event.target.value)}
          placeholder="5"
          unit="yrs"
          value={raw.horizonYears}
        />

        <Disclosure
          defaultOpen={costsOpenKey > 0}
          key={costsOpenKey}
          title={
            <span>
              TCO costs <span className="font-normal text-faint">optional</span>
            </span>
          }
        >
          <div className="flex flex-col gap-3">
            <Select
              label="Currency"
              onChange={(value) =>
                update("currency", (value as StorageGrowthCurrency | null) ?? "USD")
              }
              options={CURRENCIES}
              value={currency}
            />
            <div className="grid grid-cols-2 gap-2.5">
              <NumberField
                error={errors.drivePrice}
                label="Per drive"
                onChange={(event) => update("drivePrice", event.target.value)}
                placeholder="200"
                unit={currency}
                value={raw.drivePrice}
              />
              <NumberField
                error={errors.enclosureCost}
                label="Enclosure"
                onChange={(event) => update("enclosureCost", event.target.value)}
                placeholder="400"
                unit={currency}
                value={raw.enclosureCost}
              />
              <NumberField
                error={errors.averagePowerWatts}
                inputMode="numeric"
                label="Power"
                onChange={(event) => update("averagePowerWatts", event.target.value)}
                placeholder="60"
                unit="W"
                value={raw.averagePowerWatts}
              />
              <NumberField
                error={errors.electricityRate}
                label="Rate"
                onChange={(event) => update("electricityRate", event.target.value)}
                placeholder="0.15"
                unit="/kWh"
                value={raw.electricityRate}
              />
              <NumberField
                error={errors.backupAnnualBudget}
                label="Backup / yr"
                onChange={(event) => update("backupAnnualBudget", event.target.value)}
                placeholder="0"
                unit={currency}
                value={raw.backupAnnualBudget}
              />
              <NumberField
                error={errors.cloudRate}
                label="Cloud / TB"
                onChange={(event) => update("cloudRate", event.target.value)}
                placeholder="6"
                unit="/mo"
                value={raw.cloudRate}
              />
            </div>
          </div>
        </Disclosure>

        <div className="flex items-center gap-2 pt-1">
          <Button className="flex-1" type="submit" variant="primary">
            Forecast
          </Button>
          {dirty || shown ? (
            <Button onClick={reset} size="md" type="button" variant="ghost">
              Reset
            </Button>
          ) : null}
        </div>
      </form>

      <section aria-label="Storage growth forecast" className="min-w-0">
        {stale ? (
          <StatusMessage className="mb-4" tone="neutral">
            Inputs changed. Click Forecast to update.
          </StatusMessage>
        ) : null}

        {!shown ? (
          <div className="py-6 @3xl:py-12">
            <EmptyState
              action={
                <Button onClick={trySample} size="sm" variant="secondary">
                  Try 10 TB growing 25% on 6 × 12 TB
                </Button>
              }
              description="Shows the year your array passes 80% full, the real monthly cost per usable TB, and when owning beats renting cloud storage."
              title="Enter your data and array to forecast"
            />
          </div>
        ) : (
          <Forecast shown={shown} stale={stale} />
        )}
      </section>
    </div>
  );
}

function Forecast({ shown, stale }: { shown: Shown; stale: boolean }) {
  const { values, cloudRate } = shown;
  const currency = values.input.currency;
  const years = values.input.horizonYears;
  const months = years * 12;
  const planningTb = capacityNumber(values.planningCapacityBytes, "TB");
  const peakBytes = values.demandBytes.at(-1) ?? 0n;
  const total = Number(values.costs.totalMinor) / 100;
  const hasCosts = total > 0;
  const breakEven = hasCosts && cloudRate !== null ? breakEvenMonth(values, cloudRate) : null;
  const shortfall = values.shortfallYear;

  const { labels, series, option } = useMemo(() => {
    const demand = values.demandBytes.map((bytes) =>
      Number(capacityNumber(bytes, "TB").toFixed(2)),
    );
    const cap = Number(capacityNumber(values.planningCapacityBytes, "TB").toFixed(2));
    const chartLabels = demand.map((_, year) => (year === 0 ? "Now" : `Yr ${year}`));
    const chartSeries: ChartSeries[] = [
      { name: "Data", values: demand },
      { name: "Safe capacity (80%)", values: demand.map(() => cap) },
    ];
    // Two unstacked lines: the data area, and the safe ceiling as a dashed line.
    const chartOption: EChartsOption = {
      series: [
        {
          name: chartSeries[0].name,
          type: "line",
          data: chartSeries[0].values,
          smooth: 0.25,
          showSymbol: false,
          areaStyle: { opacity: 0.18 },
        },
        {
          name: chartSeries[1].name,
          type: "line",
          data: chartSeries[1].values,
          showSymbol: false,
          lineStyle: { type: "dashed", width: 1.5 },
        },
      ],
    };
    return { labels: chartLabels, series: chartSeries, option: chartOption };
  }, [values]);

  const drives = (Number(values.input.drivePriceMinor) * values.input.driveCount) / 100;
  const enclosure = Number(values.input.enclosureCostMinor) / 100;
  const segments = [
    { label: "Drives", value: drives, tone: "data-1" as const },
    { label: "Enclosure", value: enclosure, tone: "data-2" as const },
    { label: "Power", value: Number(values.costs.powerMinor) / 100, tone: "data-4" as const },
    { label: "Backup", value: Number(values.costs.backupMinor) / 100, tone: "data-3" as const },
  ].filter((segment) => segment.value > 0);

  return (
    <div className={cx("flex flex-col gap-6 transition-opacity", stale && "opacity-60")}>
      <Stats
        items={[
          {
            label: `Year ${years} data`,
            value: (
              <span className={shortfall !== null ? "text-danger" : undefined}>
                {formatCapacity(peakBytes, "TB", 1)}
              </span>
            ),
            note: `Safe cap ${formatCapacity(values.planningCapacityBytes, "TB", 1)} @ 80%`,
          },
          {
            label: `${years}-year TCO`,
            value: hasCosts ? (
              <span className="text-accent-text">{money(total, currency)}</span>
            ) : (
              "—"
            ),
            note: hasCosts ? `${money(total / months, currency)}/mo` : "Add costs to see",
          },
          {
            label: "Per usable TB",
            value:
              hasCosts && planningTb > 0 ? (
                <span className="text-success">
                  {money(total / planningTb / months, currency, 2)}/mo
                </span>
              ) : (
                "—"
              ),
            note: hasCosts
              ? `On ${formatCapacity(values.planningCapacityBytes, "TB", 1)}`
              : undefined,
          },
          {
            label:
              cloudRate !== null ? `Vs cloud (${money(cloudRate, currency, 2)}/TB)` : "Vs cloud",
            value:
              breakEven !== null ? (
                <span className="font-mono">Mo {breakEven}</span>
              ) : hasCosts && cloudRate !== null ? (
                <span className="text-warning">Not in {years} yrs</span>
              ) : (
                "—"
              ),
            note:
              breakEven !== null
                ? "Break-even"
                : cloudRate === null
                  ? "Add a cloud rate"
                  : hasCosts
                    ? "Cloud stays cheaper"
                    : "Add costs to see",
          },
        ]}
      />

      <div className="flex flex-col gap-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-sm text-muted">Capacity runway (Now → Yr {years})</span>
          {shortfall === null ? (
            <StatusDot tone="success">Under 80% through year {years}</StatusDot>
          ) : shortfall === 0 ? (
            <StatusDot tone="danger">Already past 80% full</StatusDot>
          ) : (
            <StatusDot tone="danger">Past 80% in year {shortfall}</StatusDot>
          )}
        </div>
        <Chart
          format={formatTb}
          height={240}
          label={`Projected data versus safe capacity over ${years} years`}
          labels={labels}
          option={option}
          series={series}
          type="area"
        />
      </div>

      {hasCosts && segments.length ? (
        <SplitBar
          format={(value) => money(value, currency)}
          label={`${years}-year TCO breakdown (${money(total, currency)})`}
          segments={segments}
        />
      ) : null}

      <p className="text-xs text-faint">
        {LAYOUTS.find((item) => item.value === values.input.layout)?.label} on{" "}
        {values.input.driveCount} × {formatCapacity(values.input.driveSizeBytes, "TB", 1)}:{" "}
        {formatCapacity(values.modeledUsableBytes, "TB", 1)} usable before filesystem overhead.
        Power assumes the box runs 24/7.
      </p>
    </div>
  );
}
