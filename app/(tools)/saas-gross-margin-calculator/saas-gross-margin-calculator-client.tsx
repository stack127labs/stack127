"use client";

import { type FormEvent, useState } from "react";
import { Button } from "@/components/ui/button";
import { ChoiceGroup } from "@/components/ui/choices";
import { type Column, DataTable } from "@/components/ui/data-table";
import { EmptyState } from "@/components/ui/empty-state";
import { type Segment, SplitBar } from "@/components/ui/meter";
import { NumberField } from "@/components/ui/number-field";
import { Badge, type BadgeTone, PrimaryResult, Stats } from "@/components/ui/results";
import { StatusMessage, type Tone } from "@/components/ui/status-message";
import { cx } from "@/components/ui/styles";
import {
  calculateSaasGrossMargin,
  SAAS_GROSS_MARGIN_CURRENCIES,
  type SaaSGrossMarginCostField,
  type SaaSGrossMarginCurrency,
  type SaaSGrossMarginValues,
} from "@/lib/saas-gross-margin-calculator/engine";

type Profile = "classic" | "ai";

type Raw = {
  profile: Profile;
  currency: SaaSGrossMarginCurrency;
  revenue: string;
} & Record<SaaSGrossMarginCostField, string>;

type Errors = Partial<Record<"revenue" | SaaSGrossMarginCostField, string>>;

const EMPTY: Raw = {
  profile: "classic",
  currency: "USD",
  revenue: "",
  hostingInfrastructure: "",
  thirdPartyDelivery: "",
  paymentProcessing: "",
  supportPeople: "",
  otherCostOfRevenue: "",
};

const SAMPLE: Raw = {
  profile: "ai",
  currency: "USD",
  revenue: "40000",
  hostingInfrastructure: "2800",
  thirdPartyDelivery: "5200",
  paymentProcessing: "1280",
  supportPeople: "2400",
  otherCostOfRevenue: "",
};

/** Our short names for the engine's cost lines, in the order the form shows them. */
const COSTS: {
  field: SaaSGrossMarginCostField;
  label: string;
  short: string;
  placeholder: string;
}[] = [
  {
    field: "hostingInfrastructure",
    label: "Hosting / cloud",
    short: "Hosting",
    placeholder: "2800",
  },
  {
    field: "thirdPartyDelivery",
    label: "AI / LLM & APIs",
    short: "AI & APIs",
    placeholder: "5200",
  },
  { field: "paymentProcessing", label: "Billing fees", short: "Billing", placeholder: "1280" },
  { field: "supportPeople", label: "Support / CS", short: "Support", placeholder: "2400" },
  { field: "otherCostOfRevenue", label: "Other COGS", short: "Other", placeholder: "0" },
];

const PROFILES = [
  { value: "classic", label: "Classic SaaS" },
  { value: "ai", label: "AI SaaS" },
];

/** Gross margin bands in percent: top quartile, typical floor, and the low line. */
const BANDS: Record<Profile, { top: number; typical: number; low: number; name: string }> = {
  classic: { top: 80, typical: 70, low: 60, name: "Classic SaaS" },
  ai: { top: 70, typical: 55, low: 40, name: "AI SaaS" },
};

const CURRENCY_UNITS = SAAS_GROSS_MARGIN_CURRENCIES.map((code) => ({ value: code, label: code }));

type Shown = { values: SaaSGrossMarginValues; profile: Profile };

function run(raw: Raw): { shown: Shown } | { errors: Errors } {
  const orZero = (value: string) => value.trim() || "0";
  const result = calculateSaasGrossMargin({
    reportingPeriod: "Monthly",
    revenueScope: "subscription",
    scopeName: "",
    currency: raw.currency,
    recognizedRevenue: raw.revenue,
    hostingInfrastructure: orZero(raw.hostingInfrastructure),
    thirdPartyDelivery: orZero(raw.thirdPartyDelivery),
    paymentProcessing: orZero(raw.paymentProcessing),
    supportPeople: orZero(raw.supportPeople),
    otherCostOfRevenue: orZero(raw.otherCostOfRevenue),
  });
  if (result.status === "invalid") {
    const errors: Errors = {
      revenue: raw.revenue.trim() ? result.errors.recognizedRevenue : "Enter monthly revenue.",
    };
    for (const { field } of COSTS) errors[field] = result.errors[field];
    return { errors };
  }
  if (result.values.recognizedRevenueCents === 0n) {
    return { errors: { revenue: "Enter revenue above 0 to get a margin." } };
  }
  return { shown: { values: result.values, profile: raw.profile } };
}

function money(cents: bigint | number, currency: SaaSGrossMarginCurrency) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    maximumFractionDigits: 0,
  }).format(Number(cents) / 100);
}

function verdict(margin: number, profile: Profile): { label: string; tone: BadgeTone } {
  const band = BANDS[profile];
  if (margin >= band.top) return { label: "Top quartile", tone: "success" };
  if (margin >= band.typical) return { label: "Typical", tone: "accent" };
  if (margin >= band.low) return { label: "Below typical", tone: "warning" };
  return { label: "Services margin", tone: "danger" };
}

export function SaasGrossMarginCalculatorClient() {
  const [raw, setRaw] = useState<Raw>(EMPTY);
  const [errors, setErrors] = useState<Errors>({});
  const [shown, setShown] = useState<Shown | null>(null);
  const [stale, setStale] = useState(false);

  const dirty = raw.revenue.trim() !== "" || COSTS.some(({ field }) => raw[field].trim() !== "");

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

  return (
    <div className="grid gap-10 border-t border-line pt-7 @3xl:grid-cols-[18.5rem_minmax(0,1fr)] @3xl:gap-10">
      <form
        className="flex min-w-0 flex-col gap-3.5 @3xl:border-r @3xl:border-line @3xl:pr-8"
        noValidate
        onSubmit={submit}
      >
        <ChoiceGroup
          choices={PROFILES}
          label="Compare against"
          look="segmented"
          onChange={(value) => update({ profile: value as Profile })}
          value={raw.profile}
        />
        <NumberField
          error={errors.revenue}
          label="Monthly revenue"
          onChange={(event) => update({ revenue: event.target.value })}
          onUnitChange={(unit) => update({ currency: unit as SaaSGrossMarginCurrency })}
          placeholder="40000"
          unitValue={raw.currency}
          units={CURRENCY_UNITS}
          value={raw.revenue}
        />

        <div className="mt-2 flex flex-col gap-3 border-t border-line pt-4">
          <p className="text-sm font-medium text-muted">
            Cost of revenue <span className="font-normal text-faint">blank counts as 0</span>
          </p>
          <div className="grid grid-cols-2 gap-2.5">
            {COSTS.map((cost) => (
              <NumberField
                className={cost.field === "otherCostOfRevenue" ? "col-span-2" : undefined}
                error={errors[cost.field]}
                key={cost.field}
                label={cost.label}
                onChange={(event) => update({ [cost.field]: event.target.value })}
                placeholder={cost.placeholder}
                unit={cost.field === "otherCostOfRevenue" ? raw.currency : undefined}
                value={raw[cost.field]}
              />
            ))}
          </div>
        </div>

        <div className="flex items-center gap-2 pt-1">
          <Button className="flex-1" type="submit" variant="primary">
            Calculate margin
          </Button>
          {dirty || shown ? (
            <Button onClick={reset} size="md" type="button" variant="ghost">
              Reset
            </Button>
          ) : null}
        </div>
      </form>

      <section aria-label="Gross margin results" className="min-w-0">
        {stale ? (
          <StatusMessage className="mb-4" tone="neutral">
            Inputs changed. Click Calculate margin to update.
          </StatusMessage>
        ) : null}

        {!shown ? (
          <div className="py-6 @3xl:py-12">
            <EmptyState
              action={
                <Button onClick={trySample} size="sm" variant="secondary">
                  Try an AI SaaS at $40K MRR
                </Button>
              }
              description="Shows gross margin and profit, which cost eats the most revenue, and how you compare with classic or AI SaaS companies."
              title="Enter revenue and costs to get your margin"
            />
          </div>
        ) : (
          <Result shown={shown} stale={stale} />
        )}
      </section>
    </div>
  );
}

type CostRow = {
  id: string;
  name: string;
  amount: number;
  revenueShare: number;
  cogsShare: number;
};

const tones: Segment["tone"][] = ["data-2", "data-3", "data-4", "data-5", "data-6"];

function guidance(
  margin: number,
  profile: Profile,
  driver: string | null,
): { tone: Tone; text: string } {
  const band = BANDS[profile];
  if (margin < 0) {
    return {
      tone: "danger",
      text: "Each sale loses money before any marketing or salaries. Fix pricing or delivery costs first.",
    };
  }
  if (margin >= band.top) {
    return {
      tone: "success",
      text: `Above the ${band.top}% top-quartile line for ${band.name}. You have room to spend on growth.`,
    };
  }
  return {
    tone: margin >= band.typical ? "neutral" : "warning",
    text: `${band.top - margin < 0.05 ? "Right at" : `${(band.top - margin).toFixed(1)} pts under`} the ${band.top}% top-quartile line for ${band.name}.${driver ? ` ${driver} is the biggest lever.` : ""}`,
  };
}

function Result({ shown, stale }: { shown: Shown; stale: boolean }) {
  const { values, profile } = shown;
  const currency = values.currency;
  const revenue = Number(values.recognizedRevenueCents);
  const cogs = Number(values.costOfRevenueCents);
  const profit = Number(values.grossProfitCents);
  const margin = Number(values.grossMarginHundredths ?? 0n) / 100;
  const band = BANDS[profile];
  const badge = verdict(margin, profile);
  const gap = margin - band.top;

  const rows: CostRow[] = COSTS.map((cost) => {
    const amount = Number(values.costsCents[cost.field]);
    return {
      id: cost.field,
      name: cost.short,
      amount,
      revenueShare: amount / revenue,
      cogsShare: cogs > 0 ? amount / cogs : 0,
    };
  })
    .filter((row) => row.amount > 0)
    .sort((a, b) => b.amount - a.amount);

  const driver = rows[0] ?? null;
  const message = guidance(margin, profile, driver?.name ?? null);

  const segments: Segment[] = [
    ...(profit > 0 ? [{ label: "Gross profit", value: profit, tone: "success" as const }] : []),
    ...rows.map((row, index) => ({
      label: row.name,
      value: row.amount,
      tone: tones[index % tones.length],
    })),
  ];

  const columns: Column<CostRow>[] = [
    { key: "name", label: "Cost" },
    {
      key: "amount",
      label: "Per month",
      type: "number",
      format: (value) => money(value, currency),
    },
    { key: "revenueShare", label: "% of revenue", type: "share" },
    {
      key: "cogsShare",
      label: "% of COGS",
      type: "number",
      format: (value) => `${(value * 100).toFixed(1)}%`,
      hideBelow: "sm",
    },
  ];

  return (
    <div className={cx("flex flex-col gap-6 transition-opacity", stale && "opacity-60")}>
      <div className="flex flex-col gap-2">
        <Badge className="w-fit" tone={badge.tone}>
          {band.name} · {badge.label}
        </Badge>
        <PrimaryResult
          label="SaaS gross margin"
          lead={`${money(profit, currency)} gross profit a month on ${money(revenue, currency)} of revenue.`}
          tone={margin < 0 ? "danger" : margin >= band.top ? "success" : "neutral"}
          value={
            values.grossMarginRoundedToZero
              ? profit < 0
                ? "−0.00%"
                : "0.00%"
              : `${margin.toFixed(1)}%`
          }
        />
      </div>

      <Stats
        items={[
          {
            label: "Gross profit",
            value: (
              <span className={profit < 0 ? "text-danger" : undefined}>
                {money(profit, currency)}
              </span>
            ),
            note: "Per month",
          },
          {
            label: "Total COGS",
            value: money(cogs, currency),
            note: `${((cogs / revenue) * 100).toFixed(1)}% of revenue`,
          },
          {
            label: "Vs top quartile",
            value: (
              <span className={gap >= 0 ? "text-success" : "text-warning"}>
                {gap >= 0 ? "+" : "−"}
                {Math.abs(gap).toFixed(1)} pts
              </span>
            ),
            note: `${band.name} line ${band.top}%`,
          },
          {
            label: "Largest cost",
            value: driver ? driver.name : "—",
            note: driver
              ? `${(driver.revenueShare * 100).toFixed(1)}% of revenue`
              : "No costs entered",
          },
        ]}
      />

      <StatusMessage tone={message.tone}>{message.text}</StatusMessage>

      {segments.length ? (
        <SplitBar
          format={(value) => money(value, currency)}
          label={
            profit < 0
              ? `Where ${money(cogs, currency)} of costs goes (${money(-profit, currency)} over revenue)`
              : `Where ${money(revenue, currency)} of monthly revenue goes`
          }
          segments={segments}
        />
      ) : null}

      {rows.length ? (
        <DataTable
          columns={columns}
          defaultSort={{ key: "amount", direction: "desc" }}
          label="Cost of revenue by category"
          rowKey="id"
          rows={rows}
        />
      ) : null}
    </div>
  );
}
