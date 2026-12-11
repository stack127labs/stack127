"use client";

import type { EChartsOption } from "echarts";
import { type FormEvent, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Chart, type ChartSeries } from "@/components/ui/chart";
import { EmptyState } from "@/components/ui/empty-state";
import { NumberField } from "@/components/ui/number-field";
import { DetailList, PrimaryResult, Stats } from "@/components/ui/results";
import { StatusMessage, type Tone } from "@/components/ui/status-message";
import { cx } from "@/components/ui/styles";
import { calculateCustomerChurn } from "@/lib/customer-churn-calculator/engine";
import {
  calculateRevenueChurn,
  REVENUE_CHURN_CURRENCIES,
  type RevenueChurnCurrency,
  type RevenueChurnValues,
} from "@/lib/revenue-churn-calculator/engine";
import { parseMoneyCents, SAAS_ECONOMICS_MAX_MONEY_CENTS } from "@/lib/saas-economics/shared";

type Raw = {
  openingAccounts: string;
  lostAccounts: string;
  openingMrr: string;
  canceledMrr: string;
  contractionMrr: string;
  expansionMrr: string;
  currency: RevenueChurnCurrency;
};

type Errors = Partial<Record<keyof Raw, string>>;

const EMPTY: Raw = {
  openingAccounts: "",
  lostAccounts: "",
  openingMrr: "",
  canceledMrr: "",
  contractionMrr: "",
  expansionMrr: "",
  currency: "USD",
};

const SAMPLE: Raw = {
  openingAccounts: "400",
  lostAccounts: "12",
  openingMrr: "50000",
  canceledMrr: "2400",
  contractionMrr: "500",
  expansionMrr: "1900",
  currency: "USD",
};

const REVENUE_KEYS = ["openingMrr", "canceledMrr", "contractionMrr", "expansionMrr"] as const;
const CURRENCY_UNITS = REVENUE_CHURN_CURRENCIES.map((code) => ({ value: code, label: code }));

type Revenue = {
  values: RevenueChurnValues;
  expansionCents: number;
  /** Gross MRR churn as a 0–1 share. */
  gross: number;
  /** Net MRR churn as a share; negative when expansion beats losses. */
  net: number;
};

type Shown = {
  opening: number;
  lost: number;
  retained: number;
  /** Logo churn as a 0–1 share, null when there were no opening accounts. */
  logo: number | null;
  logoBasisPoints: number | null;
  revenue: Revenue | null;
};

function run(raw: Raw): { shown: Shown } | { errors: Errors } {
  const errors: Errors = {};
  const logo = calculateCustomerChurn({
    openingAccounts: raw.openingAccounts,
    lostAccounts: raw.lostAccounts,
  });
  if (logo.status === "invalid") {
    errors.openingAccounts = logo.errors.openingAccounts;
    errors.lostAccounts = logo.errors.lostAccounts;
  }

  // The revenue half runs only when the visitor fills any MRR field.
  const wantsRevenue = REVENUE_KEYS.some((key) => raw[key].trim() !== "");
  let revenue: Revenue | null = null;
  if (wantsRevenue) {
    const result = calculateRevenueChurn({
      month: new Date().toISOString().slice(0, 7),
      currency: raw.currency,
      openingMrr: raw.openingMrr,
      canceledOpeningMrr: raw.canceledMrr.trim() || "0",
      reducedOpeningMrr: raw.contractionMrr.trim() || "0",
    });
    const expansion = raw.expansionMrr.trim() || "0";
    const parsedExpansion = parseMoneyCents(expansion, {
      min: 0n,
      max: SAAS_ECONOMICS_MAX_MONEY_CENTS,
    });
    if (!parsedExpansion.ok) {
      errors.expansionMrr =
        parsedExpansion.reason === "range"
          ? "Enter an amount up to 100,000,000,000."
          : "Use digits with up to two decimals, without commas or symbols.";
    }
    if (result.status === "invalid") {
      errors.openingMrr = result.errors.openingMrr;
      errors.canceledMrr = result.errors.canceledOpeningMrr;
      errors.contractionMrr = result.errors.reducedOpeningMrr;
    } else if (parsedExpansion.ok) {
      const values = result.values;
      const expansionCents = Number(parsedExpansion.value);
      if (values.openingCents === 0) {
        errors.openingMrr = "Enter starting MRR above 0 to measure revenue churn.";
      } else {
        revenue = {
          values,
          expansionCents,
          gross: values.totalLostCents / values.openingCents,
          net: (values.totalLostCents - expansionCents) / values.openingCents,
        };
      }
    }
  }

  const cleaned = Object.fromEntries(
    Object.entries(errors).filter(([, message]) => Boolean(message)),
  ) as Errors;
  if (Object.keys(cleaned).length > 0 || logo.status === "invalid") {
    return { errors: cleaned };
  }

  const values = logo.values;
  return {
    shown: {
      opening: values.openingAccounts,
      lost: values.lostAccounts,
      retained: values.retainedOpeningAccounts,
      logo: values.churnBasisPoints === null ? null : values.lostAccounts / values.openingAccounts,
      logoBasisPoints: values.churnBasisPoints,
      revenue,
    },
  };
}

const pct = (share: number, digits = 1) => `${(share * 100).toFixed(digits)}%`;
const annualize = (monthly: number) => 1 - (1 - monthly) ** 12;
const signedPct = (share: number) => `${share < 0 ? "−" : ""}${pct(Math.abs(share))}`;

function money(cents: number, currency: RevenueChurnCurrency, compact = false) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    notation: compact ? "compact" : "standard",
    maximumFractionDigits: compact ? 1 : 0,
  }).format(cents / 100);
}

export function CustomerChurnCalculatorClient() {
  const [raw, setRaw] = useState<Raw>(EMPTY);
  const [errors, setErrors] = useState<Errors>({});
  const [shown, setShown] = useState<Shown | null>(null);
  const [currency, setCurrency] = useState<RevenueChurnCurrency>("USD");
  const [stale, setStale] = useState(false);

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
      return;
    }
    setErrors({});
    setShown(outcome.shown);
    setCurrency(next.currency);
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
        <p className="text-sm font-medium text-muted">Customers this month</p>
        <div className="grid grid-cols-2 gap-2.5">
          <NumberField
            error={errors.openingAccounts}
            inputMode="numeric"
            label="Start accounts"
            onChange={(event) => update("openingAccounts", event.target.value)}
            placeholder="400"
            value={raw.openingAccounts}
          />
          <NumberField
            error={errors.lostAccounts}
            inputMode="numeric"
            label="Lost accounts"
            onChange={(event) => update("lostAccounts", event.target.value)}
            placeholder="12"
            value={raw.lostAccounts}
          />
        </div>

        <div className="mt-2 flex flex-col gap-3.5 border-t border-line pt-4">
          <p className="text-sm font-medium text-muted">
            Revenue this month <span className="font-normal text-faint">optional</span>
          </p>
          <NumberField
            error={errors.openingMrr}
            label="Starting MRR"
            onChange={(event) => update("openingMrr", event.target.value)}
            onUnitChange={(unit) => update("currency", unit)}
            placeholder="50000"
            unitValue={raw.currency}
            units={CURRENCY_UNITS}
            value={raw.openingMrr}
          />
          <div className="grid grid-cols-2 gap-2.5">
            <NumberField
              error={errors.canceledMrr}
              label="Canceled MRR"
              onChange={(event) => update("canceledMrr", event.target.value)}
              placeholder="2400"
              value={raw.canceledMrr}
            />
            <NumberField
              error={errors.contractionMrr}
              label="Contraction"
              onChange={(event) => update("contractionMrr", event.target.value)}
              placeholder="500"
              value={raw.contractionMrr}
            />
          </div>
          <NumberField
            error={errors.expansionMrr}
            hint="Upgrades from accounts you started with."
            label="Expansion MRR"
            onChange={(event) => update("expansionMrr", event.target.value)}
            placeholder="1900"
            unit={raw.currency}
            value={raw.expansionMrr}
          />
        </div>

        <div className="flex items-center gap-2 pt-1">
          <Button className="flex-1" type="submit" variant="primary">
            Calculate churn
          </Button>
          {dirty || shown ? (
            <Button onClick={reset} size="md" type="button" variant="ghost">
              Reset
            </Button>
          ) : null}
        </div>
      </form>

      <section aria-label="Churn results" className="min-w-0">
        {stale ? (
          <StatusMessage className="mb-4" tone="neutral">
            Inputs changed. Click Calculate churn to update.
          </StatusMessage>
        ) : null}

        {!shown ? (
          <div className="py-6 @3xl:py-12">
            <EmptyState
              action={
                <Button onClick={trySample} size="sm" variant="secondary">
                  Try 12 of 400 accounts lost
                </Button>
              }
              description="Shows logo churn, gross and net MRR churn side by side, what they mean over a year, and whether bigger or smaller accounts are the ones leaving."
              title="Enter this month's customers to measure churn"
            />
          </div>
        ) : (
          <Result currency={currency} shown={shown} stale={stale} />
        )}
      </section>
    </div>
  );
}

function divergence(shown: Shown, currency: RevenueChurnCurrency): { tone: Tone; text: string } {
  const { logo, revenue } = shown;
  if (!revenue) {
    return {
      tone: "neutral",
      text: "Add MRR to see if your biggest or smallest accounts are the ones leaving.",
    };
  }
  if (revenue.net < 0) {
    return {
      tone: "success",
      text: `Negative net churn: ${money(revenue.expansionCents, currency)} of expansion beats ${money(revenue.values.totalLostCents, currency)} lost, so the base grows with zero new sales.`,
    };
  }
  if (logo === null || logo === 0) {
    return {
      tone: revenue.gross > 0 ? "warning" : "success",
      text:
        revenue.gross > 0
          ? "No accounts left, but MRR still shrank. That is downgrades, not cancellations."
          : "No accounts and no MRR lost this month.",
    };
  }
  const ratio = revenue.gross / logo;
  if (ratio >= 1.25) {
    return {
      tone: "warning",
      text: `Bigger accounts are leaving: gross MRR churn (${pct(revenue.gross)}) is ${ratio.toFixed(1)}× logo churn (${pct(logo)}).`,
    };
  }
  if (ratio <= 0.75) {
    return {
      tone: "neutral",
      text: `Smaller accounts are leaving: gross MRR churn (${pct(revenue.gross)}) is well below logo churn (${pct(logo)}).`,
    };
  }
  return {
    tone: "neutral",
    text: `Logo and MRR churn move together (${pct(logo)} vs ${pct(revenue.gross)}), so losses are spread across account sizes.`,
  };
}

const formatPercent = (value: number) => `${Math.round(value)}%`;

function Result({
  shown,
  currency,
  stale,
}: {
  shown: Shown;
  currency: RevenueChurnCurrency;
  stale: boolean;
}) {
  const { logo, revenue } = shown;
  const message = divergence(shown, currency);

  const { labels, series, option } = useMemo(() => {
    const months = Array.from({ length: 13 }, (_, month) => month);
    const curve = (rate: number) =>
      months.map((month) => Number((Math.max(0, 1 - rate) ** month * 100).toFixed(1)));
    const chartSeries: ChartSeries[] = [];
    if (logo !== null) chartSeries.push({ name: "Logos", values: curve(logo) });
    if (revenue) {
      chartSeries.push({ name: "Gross MRR", values: curve(revenue.gross) });
      if (revenue.expansionCents > 0) {
        chartSeries.push({ name: "Net MRR", values: curve(revenue.net) });
      }
    }
    const chartOption: EChartsOption = {
      series: chartSeries.map((item, index) => ({
        name: item.name,
        type: "line",
        data: item.values,
        smooth: 0.25,
        showSymbol: false,
        lineStyle: index === 2 ? { type: "dashed", width: 1.5 } : { width: 2 },
      })),
    };
    return {
      labels: months.map((month) => (month === 0 ? "Now" : `Mo ${month}`)),
      series: chartSeries,
      option: chartOption,
    };
  }, [logo, revenue]);

  const lifespan = logo && logo > 0 ? 1 / logo : null;
  const averageAccount =
    revenue && shown.opening > 0 ? revenue.values.openingCents / shown.opening : null;
  const averageChurned =
    revenue && shown.lost > 0 ? revenue.values.canceledCents / shown.lost : null;

  const ends = series.map((item) => `${item.name} ${formatPercent(item.values.at(-1) ?? 0)}`);

  return (
    <div className={cx("flex flex-col gap-6 transition-opacity", stale && "opacity-60")}>
      <PrimaryResult
        label="Logo churn this month"
        lead={
          logo === null
            ? "No opening accounts, so there is no churn rate to show."
            : `${shown.lost.toLocaleString("en-US")} of ${shown.opening.toLocaleString("en-US")} accounts left. ${pct(annualize(logo))} a year at this pace.`
        }
        tone={logo !== null && logo >= 0.05 ? "warning" : "neutral"}
        value={logo === null ? "—" : pct(logo)}
      />

      <Stats
        items={[
          {
            label: "Logo churn / yr",
            value: logo === null ? "—" : pct(annualize(logo)),
            note: `${shown.retained.toLocaleString("en-US")} accounts kept`,
          },
          {
            label: "Gross MRR churn",
            value: revenue ? (
              <span className={revenue.gross > (logo ?? 0) ? "text-warning" : undefined}>
                {pct(revenue.gross)}
              </span>
            ) : (
              "—"
            ),
            note: revenue
              ? `${pct(annualize(revenue.gross))} / yr · ${money(revenue.values.totalLostCents, currency, true)}`
              : "Add MRR to see",
          },
          {
            label: "Net MRR churn",
            value: revenue ? (
              <span className={revenue.net < 0 ? "text-success" : undefined}>
                {signedPct(revenue.net)}
              </span>
            ) : (
              "—"
            ),
            note: revenue
              ? revenue.net < 0
                ? "Expansion wins"
                : `${pct(annualize(revenue.net))} / yr`
              : "Add MRR to see",
          },
          {
            label: "Avg lifespan",
            value: lifespan === null ? "—" : `${lifespan.toFixed(1)} mo`,
            note: lifespan === null ? "No churn" : "1 ÷ logo churn",
          },
        ]}
      />

      <StatusMessage tone={message.tone}>{message.text}</StatusMessage>

      {series.length ? (
        <div className="flex flex-col gap-2">
          <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
            <span className="text-muted">Starting base left after 12 months, no new sales</span>
            <span className="tabular font-mono text-xs text-muted">{ends.join(" · ")}</span>
          </div>
          <Chart
            format={formatPercent}
            height={240}
            label="Share of this month's starting accounts and MRR left over the next 12 months at the same churn rates"
            labels={labels}
            option={option}
            series={series}
            type="line"
          />
        </div>
      ) : null}

      {revenue ? (
        <DetailList
          inline
          items={[
            {
              label: "Canceled MRR",
              value: money(revenue.values.canceledCents, currency),
            },
            {
              label: "Contraction MRR",
              value: money(revenue.values.reducedCents, currency),
            },
            {
              label: "Expansion MRR",
              value: `+${money(revenue.expansionCents, currency)}`,
            },
            {
              label: "Avg churned account",
              value:
                averageChurned === null || averageAccount === null
                  ? "—"
                  : `${money(averageChurned, currency)} vs ${money(averageAccount, currency)} avg`,
            },
          ]}
        />
      ) : null}
    </div>
  );
}
