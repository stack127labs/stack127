"use client";

import Link from "next/link";
import { type FormEvent, useState } from "react";
import { ActionButton } from "@/components/ui/action-button";
import { BarList } from "@/components/ui/bars";
import { Button } from "@/components/ui/button";
import { DataTable } from "@/components/ui/data-table";
import { EmptyState } from "@/components/ui/empty-state";
import { NumberField } from "@/components/ui/number-field";
import { PrimaryResult, Stats } from "@/components/ui/results";
import { Select } from "@/components/ui/select";
import { StatusMessage } from "@/components/ui/status-message";
import { cx } from "@/components/ui/styles";
import { calculateKdpKenpEarnings, parseKdpKenpRate } from "@/lib/kdp/kenp";

type Draft = {
  marketplace: string;
  pages: string;
  rate: string;
  kenpc: string;
  royalty: string;
};

type Errors = Partial<Record<keyof Draft, string>>;

type Row = { id: string; units: bigint; text: string; selected: boolean; monthly: number };

type Shown = {
  currency: string;
  fractionDigits: number;
  pages: number;
  units: bigint;
  amount: number;
  low: number;
  high: number;
  kenpc: number | null;
  creditedPages: number | null;
  perRead: number | null;
  royalty: number | null;
  rows: Row[];
};

const MARKETPLACES = [
  { value: "Amazon.com", label: "Amazon.com · USD", currency: "USD" },
  { value: "Amazon.co.uk", label: "Amazon.co.uk · GBP", currency: "GBP" },
  { value: "Amazon.de", label: "Amazon.de · EUR", currency: "EUR" },
  { value: "Amazon.fr", label: "Amazon.fr · EUR", currency: "EUR" },
  { value: "Amazon.es", label: "Amazon.es · EUR", currency: "EUR" },
  { value: "Amazon.it", label: "Amazon.it · EUR", currency: "EUR" },
  { value: "Amazon.nl", label: "Amazon.nl · EUR", currency: "EUR" },
  { value: "Amazon.ca", label: "Amazon.ca · CAD", currency: "CAD" },
  { value: "Amazon.com.au", label: "Amazon.com.au · AUD", currency: "AUD" },
  { value: "Amazon.co.jp", label: "Amazon.co.jp · JPY", currency: "JPY" },
  { value: "Amazon.in", label: "Amazon.in · INR", currency: "INR" },
  { value: "Amazon.com.br", label: "Amazon.com.br · BRL", currency: "BRL" },
  { value: "Amazon.com.mx", label: "Amazon.com.mx · MXN", currency: "MXN" },
];

/** Recent Amazon.com KENP rates, shown as quick picks. Only offered for the US store. */
const QUICK_RATES = ["0.0040", "0.0044", "0.0048"];

/** The US sensitivity ladder, $0.0038 to $0.0052. */
const US_LADDER = ["0.0038", "0.0040", "0.0042", "0.0044", "0.0046", "0.0048", "0.0050", "0.0052"];

const KENPC_CAP = 3000;
const SCALE = 100_000_000n;

const EMPTY: Draft = { marketplace: "Amazon.com", pages: "", rate: "", kenpc: "", royalty: "" };

const PRESET: Draft = {
  marketplace: "Amazon.com",
  pages: "150000",
  rate: "0.0044",
  kenpc: "420",
  royalty: "2.58",
};

const currencyOf = (marketplace: string) =>
  MARKETPLACES.find((item) => item.value === marketplace)?.currency ?? "USD";

/** 1e-8 rate units back to a plain decimal string with up to eight places. */
function unitsText(units: bigint) {
  const whole = units / SCALE;
  const fraction = (units % SCALE).toString().padStart(8, "0").replace(/0+$/, "");
  return fraction ? `${whole}.${fraction}` : String(whole);
}

function currentMonth() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
}

const digitsOnly = (raw: string) => raw.trim().replace(/,/g, "");

function compute(draft: Draft): { shown: Shown } | { errors: Errors } {
  const errors: Errors = {};
  const currency = currencyOf(draft.marketplace);
  const month = currentMonth();
  const payout = (pages: string, rateText: string) =>
    calculateKdpKenpEarnings({
      earningsMonthText: month,
      marketplaceText: draft.marketplace,
      currencyCodeText: currency,
      kenpReadText: pages,
      rateText,
      rateBasis: "planning-assumption",
    });

  const main = payout(digitsOnly(draft.pages), draft.rate);
  if (main.status === "invalid") {
    errors.pages = main.fieldErrors.kenpRead;
    errors.rate = main.fieldErrors.rate;
    errors.marketplace = main.fieldErrors.marketplace ?? main.fieldErrors.currencyCode;
  } else if (main.status === "unavailable") {
    errors.pages = main.message;
  }

  let kenpc: number | null = null;
  const kenpcText = digitsOnly(draft.kenpc);
  if (kenpcText) {
    kenpc = /^\d+$/.test(kenpcText) ? Number(kenpcText) : Number.NaN;
    if (!Number.isSafeInteger(kenpc) || kenpc < 1 || kenpc > 100_000) {
      errors.kenpc = "Enter the KENPC as a whole number from 1 to 100,000.";
      kenpc = null;
    }
  }

  let royalty: number | null = null;
  const royaltyText = draft.royalty.trim();
  if (royaltyText) {
    royalty = /^\d+(?:\.\d{1,2})?$/.test(royaltyText) ? Number(royaltyText) : Number.NaN;
    if (!Number.isFinite(royalty) || royalty < 0 || royalty > 10_000) {
      errors.royalty = "Enter a royalty from 0 to 10,000, up to two decimals.";
      royalty = null;
    }
  }
  if (Object.values(errors).some(Boolean) || main.status !== "calculated") return { errors };

  const values = main.values;
  const minor = 10 ** values.fractionDigits;
  const toMoney = (minorUnits: string) => Number(minorUnits) / minor;
  const rate = parseKdpKenpRate(values.rateText);
  if (!rate) return { errors: { rate: "Check the rate." } };

  const at = (pages: string, units: bigint) => {
    const result = payout(pages, unitsText(units));
    return result.status === "calculated" ? toMoney(result.values.amountMinorUnits) : 0;
  };
  const pagesText = String(values.kenpRead);
  const lowUnits = (rate.units * 9n) / 10n;
  const highUnits = (rate.units * 11n) / 10n;

  const creditedPages = kenpc === null ? null : Math.min(kenpc, KENPC_CAP);
  const perRead = creditedPages === null ? null : at(String(creditedPages), rate.units);

  const ladderUnits =
    currency === "USD"
      ? US_LADDER.map((text) => parseKdpKenpRate(text)?.units ?? 0n)
      : [85n, 90n, 95n, 105n, 110n, 115n].map((factor) => (rate.units * factor) / 100n);
  const unique = [...new Set([...ladderUnits, rate.units].filter((units) => units > 0n))].sort(
    (a, b) => (a < b ? -1 : a > b ? 1 : 0),
  );
  const rows: Row[] = unique.map((units) => ({
    id: unitsText(units),
    units,
    text: unitsText(units),
    selected: units === rate.units,
    monthly: at(pagesText, units),
  }));

  return {
    shown: {
      currency: values.currencyCode,
      fractionDigits: values.fractionDigits,
      pages: values.kenpRead,
      units: rate.units,
      amount: toMoney(values.amountMinorUnits),
      low: lowUnits > 0n ? at(pagesText, lowUnits) : 0,
      high: at(pagesText, highUnits),
      kenpc,
      creditedPages,
      perRead,
      royalty,
      rows,
    },
  };
}

export function KindleUnlimitedKenpEarningsCalculatorClient() {
  const [draft, setDraft] = useState<Draft>(EMPTY);
  const [errors, setErrors] = useState<Errors>({});
  const [shown, setShown] = useState<Shown | null>(null);
  const [stale, setStale] = useState(false);

  const us = currencyOf(draft.marketplace) === "USD";
  const dirty = [draft.pages, draft.rate, draft.kenpc, draft.royalty].some((v) => v.trim() !== "");

  function update(patch: Partial<Draft>) {
    setDraft((current) => ({ ...current, ...patch }));
    if (shown) setStale(true);
  }

  function run(next: Draft) {
    const outcome = compute(next);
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
    run(draft);
  }

  function tryPreset() {
    setDraft(PRESET);
    run(PRESET);
  }

  function reset() {
    setDraft(EMPTY);
    setErrors({});
    setShown(null);
    setStale(false);
  }

  return (
    <div className="grid gap-10 border-t border-line pt-7 @3xl:grid-cols-[18.5rem_minmax(0,1fr)] @3xl:gap-10">
      <form
        className="flex min-w-0 flex-col gap-4 @3xl:border-r @3xl:border-line @3xl:pr-8"
        noValidate
        onSubmit={submit}
      >
        <Select
          className="w-full"
          error={errors.marketplace}
          label="Marketplace"
          onChange={(value) => {
            if (value && MARKETPLACES.some((item) => item.value === value))
              update({ marketplace: value });
          }}
          options={MARKETPLACES}
          value={draft.marketplace}
        />

        <NumberField
          error={errors.pages}
          inputMode="numeric"
          label="KENP pages read"
          onChange={(event) => update({ pages: event.target.value })}
          placeholder="150000"
          unit="/ month"
          value={draft.pages}
        />

        <div className="flex flex-col gap-2">
          <NumberField
            error={errors.rate}
            hint={
              us
                ? "Recent US rates sit around $0.004 to $0.005."
                : "Use the per-page rate from your KDP report for this store."
            }
            label="Rate per page"
            onChange={(event) => update({ rate: event.target.value })}
            placeholder="0.0044"
            unit={currencyOf(draft.marketplace)}
            value={draft.rate}
          />
          {us ? (
            <div className="flex flex-wrap gap-1.5">
              {QUICK_RATES.map((rate) => (
                <Button
                  aria-pressed={draft.rate.trim() === rate}
                  className={cx(draft.rate.trim() === rate && "border-accent-text text-fg")}
                  key={rate}
                  onClick={() => update({ rate })}
                  size="sm"
                  type="button"
                >
                  ${rate}
                </Button>
              ))}
            </div>
          ) : null}
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <NumberField
            error={errors.kenpc}
            inputMode="numeric"
            label={
              <span>
                Book KENPC <span className="font-normal text-faint">opt.</span>
              </span>
            }
            onChange={(event) => update({ kenpc: event.target.value })}
            placeholder="420"
            unit="pages"
            value={draft.kenpc}
          />
          <NumberField
            error={errors.royalty}
            label={
              <span>
                eBook royalty <span className="font-normal text-faint">opt.</span>
              </span>
            }
            onChange={(event) => update({ royalty: event.target.value })}
            placeholder="2.58"
            unit="/ sale"
            value={draft.royalty}
          />
        </div>

        <div className="flex items-center gap-2 pt-1">
          <Button className="flex-1" type="submit" variant="primary">
            Estimate payout
          </Button>
          {dirty || shown ? (
            <Button onClick={reset} size="md" type="button" variant="ghost">
              Reset
            </Button>
          ) : null}
        </div>
      </form>

      <section aria-label="Kindle Unlimited payout result" className="min-w-0">
        {stale ? (
          <StatusMessage className="mb-4" tone="neutral">
            Inputs changed. Click Estimate payout to update.
          </StatusMessage>
        ) : null}

        {!shown ? (
          <div className="py-6 @3xl:py-12">
            <EmptyState
              action={
                <Button onClick={tryPreset} size="sm" variant="secondary">
                  Try 150,000 pages at $0.0044
                </Button>
              }
              description="Your KU payout with a low to high range, what one full read pays, and whether a borrow beats a direct eBook sale."
              title="Enter your KENP pages read"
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
  const { currency, fractionDigits, pages, units, amount, low, high, kenpc, creditedPages } = shown;
  const { perRead, royalty, rows } = shown;
  const money = (value: number) =>
    new Intl.NumberFormat("en-US", {
      style: "currency",
      currency,
      minimumFractionDigits: fractionDigits,
      maximumFractionDigits: fractionDigits,
    }).format(value);
  const whole = (value: number) =>
    new Intl.NumberFormat("en-US", {
      style: "currency",
      currency,
      maximumFractionDigits: 0,
    }).format(value);
  const rateMoney = (text: string) =>
    new Intl.NumberFormat("en-US", {
      style: "currency",
      currency,
      minimumFractionDigits: 4,
      maximumFractionDigits: 8,
    }).format(Number(text));

  const rateNumber = Number(units) / Number(SCALE);
  const fullReads = creditedPages ? pages / creditedPages : null;
  const kuWinsAt = royalty !== null && rateNumber > 0 ? Math.ceil(royalty / rateNumber) : null;
  const diff = perRead !== null && royalty !== null ? perRead - royalty : null;

  const summary = [
    `KENP payout: ${money(amount)} (${pages.toLocaleString("en-US")} pages × ${rateMoney(unitsText(units))})`,
    `Range ±10%: ${money(low)} to ${money(high)}`,
    fullReads !== null ? `Full-book reads: ${fullReads.toFixed(1)}` : null,
    perRead !== null ? `Per full read: ${money(perRead)}` : null,
    royalty !== null ? `Direct sale royalty: ${money(royalty)}` : null,
  ]
    .filter(Boolean)
    .join("\n");

  return (
    <div className={cx("flex flex-col gap-6 transition-opacity", stale && "opacity-60")}>
      <PrimaryResult
        label="Estimated KENP payout"
        lead={`${pages.toLocaleString("en-US")} pages × ${rateMoney(unitsText(units))} per page. KDP sets the real rate after each month ends.`}
        tone="accent"
        unit="/ month"
        value={money(amount)}
      />

      <Stats
        items={[
          {
            label: "Low to high",
            value: `${whole(low)}–${whole(high)}`,
            note: "Rate ±10%",
          },
          {
            label: "Full-book reads",
            value: fullReads !== null ? fullReads.toFixed(1) : "—",
            note: kenpc !== null ? `At ${kenpc.toLocaleString("en-US")} KENPC` : "Add the KENPC",
          },
          {
            label: "Per full read",
            value: perRead !== null ? money(perRead) : "—",
            note:
              kenpc !== null && kenpc > KENPC_CAP
                ? "KU pays 3,000 pages max"
                : kenpc !== null
                  ? "One borrow, read to the end"
                  : "Add the KENPC",
          },
          {
            label: "vs direct sale",
            value:
              diff !== null ? (
                <span className={diff < 0 ? "text-danger" : "text-success"}>
                  {diff >= 0 ? "+" : "−"}
                  {money(Math.abs(diff))}
                </span>
              ) : (
                "—"
              ),
            note:
              kuWinsAt !== null
                ? kuWinsAt > KENPC_CAP
                  ? "Never (3,000-page KU cap)"
                  : `KU wins from ${kuWinsAt.toLocaleString("en-US")} KENPC`
                : "Add KENPC and royalty",
          },
        ]}
      />

      {perRead !== null && royalty !== null ? (
        <div className="flex flex-col gap-2">
          <span className="text-sm text-muted">One reader: KU full read vs direct purchase</span>
          <BarList
            look="fill"
            rows={[
              {
                label: `Direct eBook sale (your royalty)`,
                value: royalty,
                display: money(royalty),
                muted: royalty < perRead,
              },
              {
                label: `1 full KU read (${(creditedPages ?? 0).toLocaleString("en-US")} KENPC)`,
                value: perRead,
                display: money(perRead),
                muted: perRead < royalty,
              },
            ]}
          />
        </div>
      ) : null}

      <DataTable
        columns={[
          {
            key: "rate",
            label: "Rate / page",
            value: (row: Row) => Number(row.text),
            render: (row: Row) => (
              <span className={cx("tabular", row.selected && "font-medium text-accent-text")}>
                {rateMoney(row.text)}
                {row.selected ? <span className="text-xs text-faint"> · yours</span> : null}
              </span>
            ),
          },
          ...(creditedPages !== null
            ? [
                {
                  key: "read",
                  label: "Per full read",
                  type: "number" as const,
                  value: (row: Row) => (Number(row.units) / Number(SCALE)) * creditedPages,
                  format: money,
                  hideBelow: "sm" as const,
                },
              ]
            : []),
          {
            key: "monthly",
            label: "Monthly payout",
            type: "number",
            value: (row: Row) => row.monthly,
            format: money,
          },
          {
            key: "year",
            label: "Annualized",
            type: "number",
            value: (row: Row) => row.monthly * 12,
            format: whole,
            hideBelow: "sm",
          },
        ]}
        label="Payout by KENP rate"
        rowKey="id"
        rows={rows}
      />

      <div className="flex flex-wrap items-center justify-between gap-3 text-[0.8125rem]">
        <ActionButton kind="copy" label="Copy summary" text={summary} variant="ghost" />
        <Link
          className="text-muted underline decoration-line-strong underline-offset-4 hover:text-fg"
          href="/series-read-through-calculator"
        >
          Add KU to series read-through →
        </Link>
      </div>
    </div>
  );
}
