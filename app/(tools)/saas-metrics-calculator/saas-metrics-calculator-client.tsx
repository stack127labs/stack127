"use client";

import { type FormEvent, type ReactNode, useState } from "react";
import { ActionButton } from "@/components/ui/action-button";
import { Button } from "@/components/ui/button";
import { DataTable } from "@/components/ui/data-table";
import { Disclosure } from "@/components/ui/disclosure";
import { EmptyState } from "@/components/ui/empty-state";
import { NumberField } from "@/components/ui/number-field";
import { type BadgeTone, Stats, StatusDot } from "@/components/ui/results";
import { StatusMessage } from "@/components/ui/status-message";
import { cx } from "@/components/ui/styles";
import { calculateArpuArpa } from "@/lib/arpu-arpa-calculator/engine";
import {
  type CustomerLtvScenarioValues,
  calculateCustomerLifetimeValue,
} from "@/lib/customer-lifetime-value-calculator/engine";
import { calculateLtvCac, type LtvCacScenarioValues } from "@/lib/ltv-cac-calculator/engine";
import { SAAS_ECONOMICS_CURRENCIES, type SaasEconomicsCurrency } from "@/lib/saas-economics/shared";
import { calculateSaasMetrics, type SaaSMetrics } from "@/lib/saas-metrics-calculator/engine";

type Raw = {
  currency: SaasEconomicsCurrency;
  mrr: string;
  accounts: string;
  seats: string;
  startingMrr: string;
  startingCustomers: string;
  expansionMrr: string;
  contractionMrr: string;
  churnedMrr: string;
  churnedCustomers: string;
  grossMarginPercent: string;
  acquisitionSpend: string;
  newCustomers: string;
};

type Field = Exclude<keyof Raw, "currency">;
type Errors = Partial<Record<Field | "form", string>>;

const CORE: Field[] = ["mrr", "accounts", "seats"];
const RETENTION: Field[] = [
  "startingMrr",
  "startingCustomers",
  "expansionMrr",
  "contractionMrr",
  "churnedMrr",
  "churnedCustomers",
];
const UNIT: Field[] = ["grossMarginPercent", "acquisitionSpend", "newCustomers"];
const FIELDS: Field[] = [...CORE, ...RETENTION, ...UNIT];

const EMPTY: Raw = {
  currency: "USD",
  mrr: "",
  accounts: "",
  seats: "",
  startingMrr: "",
  startingCustomers: "",
  expansionMrr: "",
  contractionMrr: "",
  churnedMrr: "",
  churnedCustomers: "",
  grossMarginPercent: "",
  acquisitionSpend: "",
  newCustomers: "",
};

const SAMPLE: Raw = {
  currency: "USD",
  mrr: "45000",
  accounts: "450",
  seats: "1350",
  startingMrr: "42500",
  startingCustomers: "440",
  expansionMrr: "1800",
  contractionMrr: "300",
  churnedMrr: "1100",
  churnedCustomers: "11",
  grossMarginPercent: "80",
  acquisitionSpend: "12600",
  newCustomers: "21",
};

const CURRENCY_UNITS = SAAS_ECONOMICS_CURRENCIES.map((value) => ({ value, label: value }));

type Shown = {
  currency: SaasEconomicsCurrency;
  hub: SaaSMetrics;
  arpaCents: bigint;
  arpuCents: bigint | null;
  seatsPerAccount: number | null;
  retention: boolean;
  marginHundredths: bigint | null;
  ltv: CustomerLtvScenarioValues | null;
  unit: LtvCacScenarioValues | null;
};

function money(cents: bigint | number, currency: SaasEconomicsCurrency, digits = 0) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(Number(cents) / 100);
}

const pct = (ratio: number, digits = 1) => `${(ratio * 100).toFixed(digits)}%`;

const blank = (value: string) => value.trim() === "";

/** "12.34" to cents, or null when it isn't plain money. */
function cents(value: string): bigint | null {
  const match = /^(\d{1,13})(?:\.(\d{1,2}))?$/.exec(value.trim());
  return match ? BigInt(match[1]) * 100n + BigInt((match[2] ?? "").padEnd(2, "0")) : null;
}

function count(value: string): bigint | null {
  return /^\d{1,10}$/.test(value.trim()) ? BigInt(value.trim()) : null;
}

/** Cents or hundredths to the "12.34" form the engines parse. */
const decimalText = (value: bigint) =>
  `${value < 0n ? "-" : ""}${(value < 0n ? -value : value) / 100n}.${String((value < 0n ? -value : value) % 100n).padStart(2, "0")}`;

function thisMonth() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
}

function run(raw: Raw): { shown: Shown } | { errors: Errors } {
  const errors: Errors = {};
  const month = thisMonth();

  // ARPA (per paying account) and ARPU (per seat or user) from the ARPU/ARPA engine.
  const arpa = calculateArpuArpa({
    mode: "arpa",
    currency: raw.currency,
    period: month,
    revenue: raw.mrr,
    count: raw.accounts,
  });
  if (arpa.status === "invalid") {
    if (arpa.errors.revenue) errors.mrr = arpa.errors.revenue;
    if (arpa.errors.count) errors.accounts = arpa.errors.count;
  } else if (arpa.status === "unavailable") {
    errors.accounts = "Enter at least 1 paying account.";
  }
  let arpuCents: bigint | null = null;
  if (!blank(raw.seats)) {
    const arpu = calculateArpuArpa({
      mode: "arpu",
      currency: raw.currency,
      period: month,
      revenue: raw.mrr,
      count: raw.seats,
    });
    if (arpu.status === "invalid" && arpu.errors.count) errors.seats = arpu.errors.count;
    else if (arpu.status === "unavailable")
      errors.seats = "Enter at least 1 seat, or leave it empty.";
    else if (arpu.status === "valid") arpuCents = (arpu.values.averageTenThousandths + 50n) / 100n;
  }

  // Core MRR is the month's ending MRR. With retention numbers, new MRR is what's left over.
  const retention = RETENTION.some((key) => !blank(raw[key]));
  const mrrCents = cents(raw.mrr);
  let hubInput: Record<string, string> = {
    reportingMonth: month,
    currency: raw.currency,
    startingMrr: raw.mrr,
    newMrr: "0",
    expansionMrr: "0",
    contractionMrr: "0",
    churnedMrr: "0",
  };
  if (retention) {
    if (blank(raw.startingMrr)) errors.startingMrr = "Enter MRR at the start of the month.";
    if (blank(raw.churnedMrr)) errors.churnedMrr = "Enter churned MRR. Use 0 if none.";
    const custGiven = [raw.startingCustomers, raw.churnedCustomers].filter((v) => !blank(v)).length;
    if (custGiven === 1) {
      if (blank(raw.startingCustomers)) errors.startingCustomers = "Enter starting customers too.";
      else errors.churnedCustomers = "Enter churned customers too.";
    }
    const starting = cents(raw.startingMrr);
    const expansion = blank(raw.expansionMrr) ? 0n : cents(raw.expansionMrr);
    const contraction = blank(raw.contractionMrr) ? 0n : cents(raw.contractionMrr);
    const churned = cents(raw.churnedMrr);
    let newMrr = "0";
    if (
      mrrCents !== null &&
      starting !== null &&
      expansion !== null &&
      contraction !== null &&
      churned !== null
    ) {
      const derived = mrrCents - starting - expansion + contraction + churned;
      if (derived < 0n)
        errors.mrr = `Current MRR is ${money(-derived, raw.currency, 2)} lower than start + expansion − contraction − churn. Check the movement numbers.`;
      else newMrr = decimalText(derived);
    }
    hubInput = {
      ...hubInput,
      startingMrr: raw.startingMrr,
      newMrr,
      expansionMrr: blank(raw.expansionMrr) ? "0" : raw.expansionMrr,
      contractionMrr: blank(raw.contractionMrr) ? "0" : raw.contractionMrr,
      churnedMrr: raw.churnedMrr,
    };
    if (custGiven === 2) {
      const accounts = count(raw.accounts);
      const start = count(raw.startingCustomers);
      const lost = count(raw.churnedCustomers);
      let newAccounts = "0";
      if (accounts !== null && start !== null && lost !== null) {
        const derived = accounts - start + lost;
        if (derived < 0n)
          errors.startingCustomers =
            "Starting customers minus churned is more than paying accounts now.";
        else newAccounts = derived.toString();
      }
      hubInput = {
        ...hubInput,
        startingAccounts: raw.startingCustomers,
        newAccounts,
        churnedAccounts: raw.churnedCustomers,
      };
    }
  }

  // Unit economics: margin unlocks LTV; spend and new customers unlock CAC, LTV:CAC and payback.
  const spendGiven = !blank(raw.acquisitionSpend);
  if (spendGiven && blank(raw.grossMarginPercent))
    errors.grossMarginPercent = "Enter gross margin to see LTV:CAC and payback.";
  if (!spendGiven && !blank(raw.newCustomers))
    errors.acquisitionSpend = "Enter S&M spend, or clear new customers.";

  if (Object.keys(errors).length || arpa.status !== "valid") return { errors };

  const hub = calculateSaasMetrics(hubInput);
  if (hub.status === "invalid") {
    const map: Record<string, Field | "form"> = {
      startingMrr: "startingMrr",
      expansionMrr: "expansionMrr",
      contractionMrr: "contractionMrr",
      churnedMrr: "churnedMrr",
      startingAccounts: "startingCustomers",
      churnedAccounts: "churnedCustomers",
    };
    for (const [key, message] of Object.entries(hub.errors)) {
      const field = map[key] ?? "form";
      errors[field] ??=
        key === "newMrr" || key === "newAccounts"
          ? `${message} New MRR and new accounts come from current minus starting numbers.`
          : message;
    }
    return { errors };
  }
  const values = hub.values;
  const arpaCents = (arpa.values.averageTenThousandths + 50n) / 100n;
  const arpaText = decimalText(arpaCents);
  const churnText =
    values.customerChurn === null
      ? null
      : decimalText(BigInt(Math.round(values.customerChurn * 10000)));

  let marginHundredths: bigint | null = null;
  let ltv: CustomerLtvScenarioValues | null = null;
  let unit: LtvCacScenarioValues | null = null;
  if (!blank(raw.grossMarginPercent)) {
    const lifetime = calculateCustomerLifetimeValue({
      currency: raw.currency,
      basis: "month",
      compare: false,
      baseline: {
        arpa: arpaText,
        grossMarginPercent: raw.grossMarginPercent,
        churnPercent: churnText ?? "0",
      },
      alternative: { arpa: "", grossMarginPercent: "", churnPercent: "" },
    });
    if (lifetime.status === "invalid") {
      errors.grossMarginPercent =
        lifetime.errors["baseline.grossMarginPercent"] ?? "Check gross margin.";
      return { errors };
    }
    ltv = lifetime.values.baseline;
    marginHundredths = ltv.grossMarginHundredths;
  }
  if (spendGiven && ltv) {
    const newCustomers = blank(raw.newCustomers)
      ? (values.accounts?.new.toString() ?? "")
      : raw.newCustomers;
    if (blank(newCustomers)) {
      errors.newCustomers = "Enter new customers this month.";
      return { errors };
    }
    const scenario = {
      arpa: arpaText,
      grossMarginPercent: raw.grossMarginPercent,
      churnPercent: churnText ?? "0",
      ltv: "",
      cac: "",
      acquisitionSpend: raw.acquisitionSpend,
      newCustomers,
      cacScope: "allAcquisition",
    };
    const result = calculateLtvCac({
      currency: raw.currency,
      ltvSource: "model",
      cacSource: "spend",
      basis: "month",
      compare: false,
      baseline: scenario,
      alternative: scenario,
    });
    if (result.status === "invalid") {
      errors.acquisitionSpend = result.errors["baseline.acquisitionSpend"];
      errors.newCustomers = result.errors["baseline.newCustomers"];
      if (!errors.acquisitionSpend && !errors.newCustomers)
        errors.form = Object.values(result.errors)[0];
      return { errors };
    }
    unit = result.values.baseline;
  }

  const seats = blank(raw.seats) ? null : Number(raw.seats.trim());
  return {
    shown: {
      currency: raw.currency,
      hub: values,
      arpaCents,
      arpuCents,
      seatsPerAccount: seats !== null ? seats / Number(arpa.values.count) : null,
      retention,
      marginHundredths,
      ltv,
      unit,
    },
  };
}

export function SaasMetricsCalculatorClient() {
  const [raw, setRaw] = useState<Raw>(EMPTY);
  const [errors, setErrors] = useState<Errors>({});
  const [shown, setShown] = useState<Shown | null>(null);
  const [stale, setStale] = useState(false);
  const [retentionOpen, setRetentionOpen] = useState(false);
  const [unitOpen, setUnitOpen] = useState(false);
  const [openKey, setOpenKey] = useState(0);

  const dirty = FIELDS.some((key) => raw[key].trim() !== "");

  function update(key: keyof Raw, value: string) {
    setRaw((current) => ({ ...current, [key]: value }));
    if (shown) setStale(true);
  }

  function calculate(next: Raw) {
    const outcome = run(next);
    if ("errors" in outcome) {
      setErrors(outcome.errors);
      const needRetention = RETENTION.some((key) => Boolean(outcome.errors[key]));
      const needUnit = UNIT.some((key) => Boolean(outcome.errors[key]));
      if (needRetention || needUnit) {
        if (needRetention) setRetentionOpen(true);
        if (needUnit) setUnitOpen(true);
        setOpenKey((key) => key + 1);
      }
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
    setRetentionOpen(true);
    setUnitOpen(true);
    setOpenKey((key) => key + 1);
    calculate(SAMPLE);
  }

  function reset() {
    setRaw(EMPTY);
    setErrors({});
    setShown(null);
    setStale(false);
    setRetentionOpen(false);
    setUnitOpen(false);
    setOpenKey((key) => key + 1);
  }

  const field = (
    key: Field,
    label: string,
    placeholder: string,
    unit?: string,
    numeric = false,
  ) => (
    <NumberField
      error={errors[key]}
      inputMode={numeric ? "numeric" : undefined}
      label={label}
      onChange={(event) => update(key, event.target.value)}
      placeholder={placeholder}
      unit={unit}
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
          error={errors.mrr}
          label="Current MRR"
          onChange={(event) => update("mrr", event.target.value)}
          onUnitChange={(unit) => update("currency", unit)}
          placeholder="45000"
          unitValue={raw.currency}
          units={CURRENCY_UNITS}
          value={raw.mrr}
        />
        <div className="grid grid-cols-2 gap-2.5">
          {field("accounts", "Paying accounts", "450", undefined, true)}
          <NumberField
            error={errors.seats}
            hint="Optional, for ARPU"
            inputMode="numeric"
            label="Seats / users"
            onChange={(event) => update("seats", event.target.value)}
            placeholder="1350"
            value={raw.seats}
          />
        </div>

        <Disclosure
          defaultOpen={retentionOpen}
          key={`retention-${openKey}`}
          title={
            <span>
              Retention <span className="font-normal text-faint">optional</span>
            </span>
          }
        >
          <div className="grid grid-cols-2 gap-2.5">
            {field("startingMrr", "Starting MRR", "42500", raw.currency)}
            {field("startingCustomers", "Starting cust.", "440", undefined, true)}
            {field("churnedMrr", "Churned MRR", "1100", raw.currency)}
            {field("churnedCustomers", "Churned cust.", "11", undefined, true)}
            {field("expansionMrr", "Expansion", "1800", raw.currency)}
            {field("contractionMrr", "Contraction", "300", raw.currency)}
          </div>
        </Disclosure>

        <Disclosure
          defaultOpen={unitOpen}
          key={`unit-${openKey}`}
          title={
            <span>
              Unit economics <span className="font-normal text-faint">optional</span>
            </span>
          }
        >
          <div className="grid grid-cols-2 gap-2.5">
            {field("grossMarginPercent", "Gross margin", "80", "%")}
            {field("newCustomers", "New customers", "21", undefined, true)}
            <div className="col-span-2">
              {field("acquisitionSpend", "S&M spend this month", "12600", raw.currency)}
            </div>
          </div>
        </Disclosure>

        {errors.form ? <StatusMessage tone="danger">{errors.form}</StatusMessage> : null}

        <div className="flex items-center gap-2 pt-1">
          <Button className="flex-1" type="submit" variant="primary">
            Calculate metrics
          </Button>
          {dirty || shown ? (
            <Button onClick={reset} size="md" type="button" variant="ghost">
              Reset
            </Button>
          ) : null}
        </div>
      </form>

      <section aria-label="SaaS metrics result" className="min-w-0">
        {stale ? (
          <StatusMessage className="mb-4" tone="neutral">
            Inputs changed. Click Calculate metrics to update.
          </StatusMessage>
        ) : null}

        {!shown ? (
          <div className="py-6 @3xl:py-12">
            <EmptyState
              action={
                <Button onClick={trySample} size="sm" variant="secondary">
                  Try $45K MRR with 450 accounts
                </Button>
              }
              description="ARR, ARPA and ARPU from just MRR and accounts. Add retention for NRR, GRR and churn, and unit economics for LTV:CAC and payback."
              title="Start with MRR and paying accounts"
            />
          </div>
        ) : (
          <Scorecard shown={shown} stale={stale} />
        )}
      </section>
    </div>
  );
}

type Kpi = {
  key: string;
  metric: string;
  value: string;
  target: string;
  tone: BadgeTone;
  signal: string;
};

function Group({
  title,
  action,
  children,
}: {
  title: string;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm text-muted">{title}</h3>
        {action}
      </div>
      {children}
    </div>
  );
}

function Scorecard({ shown, stale }: { shown: Shown; stale: boolean }) {
  const { currency, hub, unit, ltv } = shown;
  const finiteLtv = ltv?.estimate.kind === "finite" ? Number(ltv.estimate.grossProfit.cents) : null;
  const ratio = unit?.ratio.kind === "finite" ? Number(unit.ratio.hundredths) / 100 : null;
  const payback = unit?.payback?.kind === "finite" ? Number(unit.payback.tenths) / 10 : null;
  const annualChurn = hub.customerChurn === null ? null : 1 - (1 - hub.customerChurn) ** 12;
  const margin = shown.marginHundredths === null ? null : Number(shown.marginHundredths) / 10000;

  const kpis: Kpi[] = [];
  if (shown.retention && hub.nrr !== null)
    kpis.push({
      key: "nrr",
      metric: "Net revenue retention",
      value: pct(hub.nrr),
      target: "Over 100%",
      tone: hub.nrr >= 1 ? "success" : hub.nrr >= 0.98 ? "warning" : "danger",
      signal: hub.nrr >= 1 ? "Expansion beats losses" : "Losing more than you expand",
    });
  if (shown.retention && hub.grr !== null)
    kpis.push({
      key: "grr",
      metric: "Gross revenue retention",
      value: pct(hub.grr),
      target: "Over 98% / mo",
      tone: hub.grr >= 0.98 ? "success" : hub.grr >= 0.96 ? "warning" : "danger",
      signal: hub.grr >= 0.98 ? "Sticky revenue" : "Revenue is leaking",
    });
  if (hub.customerChurn !== null)
    kpis.push({
      key: "churn",
      metric: "Customer churn",
      value: `${pct(hub.customerChurn, 2)} / mo`,
      target: "Under 3% / mo",
      tone:
        hub.customerChurn <= 0.02 ? "success" : hub.customerChurn <= 0.03 ? "warning" : "danger",
      signal: hub.customerChurn <= 0.02 ? "Low" : hub.customerChurn <= 0.03 ? "Watch it" : "High",
    });
  if (margin !== null)
    kpis.push({
      key: "margin",
      metric: "Gross margin",
      value: pct(margin, 0),
      target: "75%+",
      tone: margin >= 0.75 ? "success" : margin >= 0.6 ? "warning" : "danger",
      signal: margin >= 0.75 ? "Software-like" : "Services-heavy",
    });
  if (ratio !== null)
    kpis.push({
      key: "ratio",
      metric: "LTV:CAC",
      value: `${ratio.toFixed(1)}×`,
      target: "3× – 5×",
      tone: ratio >= 3 ? "success" : ratio >= 1 ? "warning" : "danger",
      signal:
        ratio > 5
          ? "Room to spend more"
          : ratio >= 3
            ? "Strong"
            : ratio >= 1
              ? "Tight"
              : "Underwater",
    });
  if (payback !== null)
    kpis.push({
      key: "payback",
      metric: "CAC payback",
      value: `${payback.toFixed(1)} mo`,
      target: "Under 12 mo",
      tone: payback <= 12 ? "success" : payback <= 18 ? "warning" : "danger",
      signal: payback <= 12 ? "Fast recovery" : payback <= 18 ? "Slow" : "Too slow",
    });

  const lines = [
    `SaaS metrics — ${hub.monthLabel}`,
    `MRR ${money(hub.endingMrrCents, currency)} · ARR ${money(hub.endingArrCents, currency)}`,
    `ARPA ${money(shown.arpaCents, currency, 2)} per account${
      shown.arpuCents !== null
        ? ` · ARPU ${money(shown.arpuCents, currency, 2)} per seat (${shown.seatsPerAccount?.toFixed(1)} seats per account)`
        : ""
    }`,
  ];
  if (shown.retention)
    lines.push(
      [
        hub.nrr !== null ? `NRR ${pct(hub.nrr)}` : null,
        hub.grr !== null ? `GRR ${pct(hub.grr)}` : null,
        hub.customerChurn !== null ? `Customer churn ${pct(hub.customerChurn, 2)}/mo` : null,
        `Net new MRR ${money(hub.netNewMrrCents, currency)}`,
      ]
        .filter(Boolean)
        .join(" · "),
    );
  if (margin !== null)
    lines.push(
      [
        `Gross margin ${pct(margin, 0)}`,
        finiteLtv !== null ? `LTV ${money(finiteLtv, currency)}` : null,
        unit ? `CAC ${money(unit.cac.cents, currency)}` : null,
        ratio !== null ? `LTV:CAC ${ratio.toFixed(1)}×` : null,
        payback !== null ? `CAC payback ${payback.toFixed(1)} mo` : null,
      ]
        .filter(Boolean)
        .join(" · "),
    );
  const summary = lines.join("\n");

  return (
    <div className={cx("flex flex-col gap-6 transition-opacity", stale && "opacity-60")}>
      <Group
        action={<ActionButton kind="copy" label="Copy board summary" text={summary} />}
        title="Revenue & per-account"
      >
        <Stats
          items={[
            { label: "MRR", value: money(hub.endingMrrCents, currency), note: hub.monthLabel },
            {
              label: "ARR",
              value: (
                <span className="text-accent-text">{money(hub.endingArrCents, currency)}</span>
              ),
              note: "MRR × 12",
            },
            {
              label: "ARPA",
              value: money(shown.arpaCents, currency, 2),
              note: "Per paying account",
            },
            {
              label: "ARPU",
              value: shown.arpuCents === null ? "—" : money(shown.arpuCents, currency, 2),
              note: shown.arpuCents === null ? "Add seats to see" : "Per seat or user",
            },
            {
              label: "Seats / account",
              value: shown.seatsPerAccount === null ? "—" : shown.seatsPerAccount.toFixed(1),
              note: "ARPA ÷ ARPU",
            },
          ]}
          minWidth="8rem"
        />
      </Group>

      {shown.retention ? (
        <Group title="Retention">
          <Stats
            items={[
              {
                label: "NRR",
                value: hub.nrr === null ? "—" : pct(hub.nrr),
                note: "This month",
              },
              {
                label: "GRR",
                value: hub.grr === null ? "—" : pct(hub.grr),
                note: "Without expansion",
              },
              {
                label: "Customer churn",
                value: hub.customerChurn === null ? "—" : pct(hub.customerChurn, 2),
                note: annualChurn === null ? "Add customer counts" : `${pct(annualChurn)} a year`,
              },
              {
                label: "Net new MRR",
                value: (
                  <span className={hub.netNewMrrCents < 0 ? "text-danger" : undefined}>
                    {money(hub.netNewMrrCents, currency)}
                  </span>
                ),
                note:
                  hub.mrrGrowth === null
                    ? `New ${money(hub.newMrrCents, currency)}`
                    : `${pct(hub.mrrGrowth)} growth`,
              },
            ]}
            minWidth="8rem"
          />
        </Group>
      ) : null}

      {ltv ? (
        <Group title="Unit economics">
          <Stats
            items={[
              {
                label: "Gross-profit LTV",
                value: finiteLtv === null ? "—" : money(finiteLtv, currency),
                note:
                  ltv.estimate.kind === "finite"
                    ? `${(Number(ltv.estimate.lifetimeTenths) / 10).toFixed(0)} mo average life`
                    : "Needs customer churn",
              },
              {
                label: "CAC",
                value: unit ? money(unit.cac.cents, currency) : "—",
                note: unit ? "S&M ÷ new customers" : "Add S&M spend",
              },
              {
                label: "LTV:CAC",
                value: ratio === null ? "—" : `${ratio.toFixed(1)}×`,
                note: "Target over 3×",
              },
              {
                label: "CAC payback",
                value: payback === null ? "—" : `${payback.toFixed(1)} mo`,
                note: "Target under 12 mo",
              },
            ]}
            minWidth="8rem"
          />
        </Group>
      ) : null}

      {kpis.length > 0 ? (
        <DataTable
          columns={[
            { key: "metric", label: "KPI" },
            { key: "value", label: "Yours", className: "tabular font-mono" },
            { key: "target", label: "Healthy", hideBelow: "sm" },
            {
              key: "signal",
              label: "Signal",
              render: (row: Kpi) => <StatusDot tone={row.tone}>{row.signal}</StatusDot>,
            },
          ]}
          label="KPI benchmarks"
          rowKey="key"
          rows={kpis}
        />
      ) : (
        <StatusMessage tone="neutral">
          Add retention or unit economics to see NRR, churn, LTV:CAC and payback against benchmarks.
        </StatusMessage>
      )}
    </div>
  );
}
