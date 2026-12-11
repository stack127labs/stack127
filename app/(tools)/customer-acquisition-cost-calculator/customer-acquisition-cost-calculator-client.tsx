"use client";

import { type FormEvent, useState } from "react";
import { Button } from "@/components/ui/button";
import { DataTable } from "@/components/ui/data-table";
import { EmptyState } from "@/components/ui/empty-state";
import { type Segment, SplitBar } from "@/components/ui/meter";
import { NumberField } from "@/components/ui/number-field";
import { PrimaryResult, Stats } from "@/components/ui/results";
import { StatusMessage } from "@/components/ui/status-message";
import { cx } from "@/components/ui/styles";
import {
  type CacCostCategory,
  type CacPerCustomer,
  type CacScenarioInput,
  type CustomerAcquisitionCostValues,
  calculateCustomerAcquisitionCost,
} from "@/lib/customer-acquisition-cost-calculator/engine";
import { SAAS_ECONOMICS_CURRENCIES, type SaasEconomicsCurrency } from "@/lib/saas-economics/shared";

type Raw = {
  currency: SaasEconomicsCurrency;
  paidMedia: string;
  salesMarketingPay: string;
  agencies: string;
  toolsContentEvents: string;
  newCustomers: string;
  paidCustomers: string;
};

type Field = Exclude<keyof Raw, "currency">;
type Errors = Partial<Record<Field | "form", string>>;

const EMPTY: Raw = {
  currency: "USD",
  paidMedia: "",
  salesMarketingPay: "",
  agencies: "",
  toolsContentEvents: "",
  newCustomers: "",
  paidCustomers: "",
};

const SAMPLE: Raw = {
  currency: "USD",
  paidMedia: "14000",
  salesMarketingPay: "18000",
  agencies: "4000",
  toolsContentEvents: "2000",
  newCustomers: "120",
  paidCustomers: "50",
};

const FIELDS: Field[] = [
  "paidMedia",
  "salesMarketingPay",
  "agencies",
  "toolsContentEvents",
  "newCustomers",
  "paidCustomers",
];

const CURRENCY_UNITS = SAAS_ECONOMICS_CURRENCIES.map((value) => ({ value, label: value }));

const BUCKETS: Record<CacCostCategory, { label: string; short: string }> = {
  paidMedia: { label: "Paid ads", short: "Ads" },
  salesMarketingPay: { label: "Sales & marketing salaries", short: "Salaries" },
  agencies: { label: "Agencies & freelancers", short: "Agencies" },
  toolsContentEvents: { label: "Tools, content & events", short: "Tools" },
};

const BLANK_SCENARIO: CacScenarioInput = {
  paidMedia: "",
  salesMarketingPay: "",
  agencies: "",
  toolsContentEvents: "",
  sharedCosts: "",
  allocationMethod: "share",
  sharePercent: "",
  acquisitionHours: "",
  totalHours: "",
  acquisitionHeadcount: "",
  totalHeadcount: "",
  founderHours: "",
  founderHourlyValue: "",
  newCustomers: "",
  paidCustomers: "",
  timing: "samePeriod",
};

type Row = {
  key: CacCostCategory;
  bucket: string;
  spend: number;
  perCustomer: number | null;
  share: number;
};

function money(cents: bigint | number, currency: SaasEconomicsCurrency, digits = 2) {
  const value = typeof cents === "bigint" ? Number(cents) / 100 : cents / 100;
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(value);
}

function perCustomerText(value: CacPerCustomer | null, currency: SaasEconomicsCurrency) {
  if (!value) return "—";
  return value.kind === "finite" ? money(value.cents, currency) : "No customers";
}

function run(raw: Raw): { values: CustomerAcquisitionCostValues } | { errors: Errors } {
  const result = calculateCustomerAcquisitionCost({
    currency: raw.currency,
    includeShared: false,
    includeFounderTime: false,
    compare: false,
    baseline: {
      ...BLANK_SCENARIO,
      paidMedia: raw.paidMedia,
      salesMarketingPay: raw.salesMarketingPay,
      agencies: raw.agencies,
      toolsContentEvents: raw.toolsContentEvents,
      newCustomers: raw.newCustomers,
      paidCustomers: raw.paidCustomers,
    },
    alternative: BLANK_SCENARIO,
  });
  if (result.status === "valid") return { values: result.values };
  const errors: Errors = {};
  for (const [key, message] of Object.entries(result.errors)) {
    const field = key.replace("baseline.", "") as Field;
    if (FIELDS.includes(field)) errors[field] ??= message;
    else errors.form ??= message;
  }
  return { errors };
}

export function CustomerAcquisitionCostCalculatorClient() {
  const [raw, setRaw] = useState<Raw>(EMPTY);
  const [errors, setErrors] = useState<Errors>({});
  const [shown, setShown] = useState<CustomerAcquisitionCostValues | null>(null);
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
    setShown(outcome.values);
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

  const costField = (key: Field, label: string, placeholder: string) => (
    <NumberField
      error={errors[key]}
      label={label}
      onChange={(event) => update(key, event.target.value)}
      placeholder={placeholder}
      unit={raw.currency}
      value={raw[key]}
    />
  );

  return (
    <div className="grid gap-10 border-t border-line pt-7 @3xl:grid-cols-[18.5rem_minmax(0,1fr)] @3xl:gap-10">
      <form
        className="flex min-w-0 flex-col gap-3.5 @3xl:border-r @3xl:border-line @3xl:pr-8"
        noValidate
        onSubmit={submit}
      >
        <NumberField
          error={errors.paidMedia}
          label="Paid ads"
          onChange={(event) => update("paidMedia", event.target.value)}
          onUnitChange={(unit) => update("currency", unit)}
          placeholder="14000"
          unitValue={raw.currency}
          units={CURRENCY_UNITS}
          value={raw.paidMedia}
        />
        <div className="grid grid-cols-2 gap-2.5">
          {costField("salesMarketingPay", "S&M salaries", "18000")}
          {costField("agencies", "Agencies", "4000")}
        </div>
        {costField("toolsContentEvents", "Tools, content & events", "2000")}

        <div className="grid grid-cols-2 gap-2.5 border-t border-line pt-3.5">
          <NumberField
            error={errors.newCustomers}
            inputMode="numeric"
            label="New customers"
            onChange={(event) => update("newCustomers", event.target.value)}
            placeholder="120"
            value={raw.newCustomers}
          />
          <NumberField
            error={errors.paidCustomers}
            hint="Optional"
            inputMode="numeric"
            label="From paid ads"
            onChange={(event) => update("paidCustomers", event.target.value)}
            placeholder="50"
            value={raw.paidCustomers}
          />
        </div>

        {errors.form ? <StatusMessage tone="danger">{errors.form}</StatusMessage> : null}

        <div className="flex items-center gap-2 pt-1">
          <Button className="flex-1" type="submit" variant="primary">
            Calculate CAC
          </Button>
          {dirty || shown ? (
            <Button onClick={reset} size="md" type="button" variant="ghost">
              Reset
            </Button>
          ) : null}
        </div>
      </form>

      <section aria-label="Customer acquisition cost result" className="min-w-0">
        {stale ? (
          <StatusMessage className="mb-4" tone="neutral">
            Inputs changed. Click Calculate CAC to update.
          </StatusMessage>
        ) : null}

        {!shown ? (
          <div className="py-6 @3xl:py-12">
            <EmptyState
              action={
                <Button onClick={trySample} size="sm" variant="secondary">
                  Try $38K spend for 120 customers
                </Button>
              }
              description="Blended CAC, paid-only CAC, and how much of every new customer goes to ads, salaries, agencies and tools."
              title="Enter one month of sales & marketing spend"
            />
          </div>
        ) : (
          <Result stale={stale} values={shown} />
        )}
      </section>
    </div>
  );
}

function Result({ values, stale }: { values: CustomerAcquisitionCostValues; stale: boolean }) {
  const { currency, baseline } = values;
  const total = Number(baseline.cashTotalCents);
  const customers = Number(baseline.newCustomers);
  const paid = baseline.paidCustomers === null ? null : Number(baseline.paidCustomers);
  const blended = baseline.cashCac;
  const paidCac = baseline.paidMediaCac;

  const rows: Row[] = baseline.costs
    .filter((line) => line.enteredCents !== null)
    .map((line) => ({
      key: line.category,
      bucket: BUCKETS[line.category].label,
      spend: Number(line.enteredCents),
      perCustomer: line.perCustomerCents === null ? null : Number(line.perCustomerCents),
      share: total > 0 ? Number(line.enteredCents) / total : 0,
    }));

  const tones: Segment["tone"][] = ["data-1", "data-2", "data-3", "data-4"];
  const segments: Segment[] = rows
    .filter((row) => row.spend > 0)
    .map((row, index) => ({
      label: BUCKETS[row.key].short,
      value: customers > 0 ? row.spend / customers : row.spend,
      tone: tones[index % tones.length],
    }));

  let verdict: { tone: "neutral" | "success" | "warning"; text: string };
  if (paid === null || !paidCac) {
    verdict = {
      tone: "neutral",
      text: "Add how many customers came from paid ads to split paid CAC from blended CAC.",
    };
  } else if (blended.kind !== "finite" || paidCac.kind !== "finite") {
    verdict = { tone: "neutral", text: "Paid-only CAC needs at least one paid-ad customer." };
  } else if (paidCac.cents > blended.cents) {
    const times = Number(paidCac.cents) / Math.max(1, Number(blended.cents));
    verdict = {
      tone: "warning",
      text: `Ads cost ${money(paidCac.cents, currency)} per paid customer, ${times.toFixed(1)}× your blended CAC. The ${customers - paid} organic customers are pulling the blended number down.`,
    };
  } else {
    verdict = {
      tone: "success",
      text: `Ads alone cost ${money(paidCac.cents, currency)} per paid customer, under your ${money(blended.cents, currency)} blended CAC. Most of what a customer costs you is people and tools, not ads.`,
    };
  }

  return (
    <div className={cx("flex flex-col gap-6 transition-opacity", stale && "opacity-60")}>
      <PrimaryResult
        label="Blended CAC"
        lead={`${money(baseline.cashTotalCents, currency, 0)} of sales & marketing ÷ ${customers.toLocaleString("en-US")} new customers`}
        tone="accent"
        value={blended.kind === "finite" ? money(blended.cents, currency) : "—"}
      />

      <Stats
        items={[
          {
            label: "Paid-only CAC",
            value: perCustomerText(paidCac, currency),
            note: paid === null ? "Add paid customers" : "Ad spend ÷ paid customers",
          },
          {
            label: "Total S&M spend",
            value: money(baseline.cashTotalCents, currency, 0),
            note: `${rows.length} cost bucket${rows.length === 1 ? "" : "s"}`,
          },
          {
            label: "New customers",
            value: customers.toLocaleString("en-US"),
            note: paid === null ? undefined : `${paid} paid · ${customers - paid} organic`,
          },
          {
            label: "Paid share",
            value:
              paid === null || customers === 0 ? "—" : `${((paid / customers) * 100).toFixed(1)}%`,
            note: "Of new customers",
          },
        ]}
      />

      {segments.length > 0 ? (
        <SplitBar
          format={(value) => money(Math.round(value), currency, 0)}
          label={
            blended.kind === "finite"
              ? `Where each customer's ${money(blended.cents, currency)} goes`
              : "Spend by bucket"
          }
          segments={segments}
        />
      ) : null}

      <StatusMessage tone={verdict.tone}>{verdict.text}</StatusMessage>

      <DataTable
        columns={[
          { key: "bucket", label: "Cost bucket" },
          {
            key: "spend",
            label: "Spend",
            type: "number",
            format: (value) => money(value, currency, 0),
          },
          {
            key: "perCustomer",
            label: "Per customer",
            type: "number",
            value: (row: Row) => row.perCustomer ?? 0,
            render: (row: Row) =>
              row.perCustomer === null ? "—" : money(row.perCustomer, currency),
          },
          { key: "share", label: "Share", type: "share" },
        ]}
        label="CAC by cost bucket"
        rowKey="key"
        rows={rows}
      />
    </div>
  );
}
