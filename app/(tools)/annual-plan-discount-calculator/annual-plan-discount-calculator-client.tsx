"use client";

import Link from "next/link";
import { type FormEvent, useState } from "react";
import { BarList } from "@/components/ui/bars";
import { Button } from "@/components/ui/button";
import { ChoiceGroup } from "@/components/ui/choices";
import { DataTable } from "@/components/ui/data-table";
import { EmptyState } from "@/components/ui/empty-state";
import { NumberField } from "@/components/ui/number-field";
import { type BadgeTone, PrimaryResult, Stats, StatusDot } from "@/components/ui/results";
import { Select } from "@/components/ui/select";
import { StatusMessage } from "@/components/ui/status-message";
import { cx } from "@/components/ui/styles";
import {
  ANNUAL_PLAN_FEE_PRESETS,
  type AnnualPlanErrors,
  type AnnualPlanFeePresetId,
  type AnnualPlanHorizon,
  type AnnualPlanHorizonResult,
  type AnnualPlanInput,
  type AnnualPlanOfferMode,
  type AnnualPlanValues,
  calculateAnnualPlanDiscount,
} from "@/lib/annual-plan-discount-calculator/engine";
import { SAAS_ECONOMICS_CURRENCIES, type SaasEconomicsCurrency } from "@/lib/saas-economics/shared";

type Draft = {
  currency: SaasEconomicsCurrency;
  monthlyPrice: string;
  offerMode: AnnualPlanOfferMode;
  offer: string;
  monthlyChurnPercent: string;
  annualRenewalPercent: string;
  feePreset: AnnualPlanFeePresetId;
  feePercent: string;
  feeFixed: string;
};

type Rung = { id: string; label: string; mode: AnnualPlanOfferMode; value: string };
type LadderRow = { id: string; label: string; yours: boolean; values: AnnualPlanValues };
type Shown = { draft: Draft; values: AnnualPlanValues; ladder: LadderRow[] };

const UNITS = SAAS_ECONOMICS_CURRENCIES.map((code) => ({ value: code, label: code }));

const OFFER_FIELDS: Record<AnnualPlanOfferMode, keyof AnnualPlanInput> = {
  monthsFree: "monthsFree",
  discount: "discountPercent",
  annualPrice: "annualPrice",
};

const FEE_OPTIONS = [
  { value: "none", label: "No processor fees" },
  ...ANNUAL_PLAN_FEE_PRESETS.map((preset) => ({
    value: preset.id,
    label: `${preset.label} (${Number(preset.percentHundredths) / 100}% + $${(Number(preset.fixedCents) / 100).toFixed(2)})`,
    description: preset.scope,
  })),
  { value: "custom", label: "Custom fee" },
];

const RUNGS: Rung[] = [
  { id: "d0", label: "No discount", mode: "discount", value: "0" },
  { id: "d10", label: "10% off", mode: "discount", value: "10" },
  { id: "d15", label: "15% off", mode: "discount", value: "15" },
  { id: "m2", label: "2 months free", mode: "monthsFree", value: "2" },
  { id: "d20", label: "20% off", mode: "discount", value: "20" },
  { id: "d25", label: "25% off", mode: "discount", value: "25" },
];

const EMPTY: Draft = {
  currency: "USD",
  monthlyPrice: "",
  offerMode: "monthsFree",
  offer: "",
  monthlyChurnPercent: "",
  annualRenewalPercent: "",
  feePreset: "none",
  feePercent: "",
  feeFixed: "",
};

const PRESET: Draft = {
  ...EMPTY,
  monthlyPrice: "49",
  offer: "2",
  monthlyChurnPercent: "5",
  annualRenewalPercent: "70",
  feePreset: "stripeCard",
  feePercent: "2.9",
  feeFixed: "0.30",
};

function isCurrency(value: unknown): value is SaasEconomicsCurrency {
  return (
    typeof value === "string" && (SAAS_ECONOMICS_CURRENCIES as readonly string[]).includes(value)
  );
}

function money(cents: bigint | number, currency: string, digits = 2) {
  const value = Number(cents);
  const fraction = digits === 2 && Math.round(value) % 100 === 0 ? 0 : digits;
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    minimumFractionDigits: fraction,
    maximumFractionDigits: fraction,
  }).format(value / 100);
}

const signedMoney = (cents: bigint | number, currency: string) =>
  `${Number(cents) < 0 ? "−" : "+"}${money(Math.abs(Number(cents)), currency)}`;

const tenths = (value: bigint) => `${(Number(value) / 10).toFixed(1).replace(/\.0$/, "")}%`;

function engineInput(draft: Draft, mode: AnnualPlanOfferMode, offer: string): AnnualPlanInput {
  return {
    currency: draft.currency,
    monthlyPrice: draft.monthlyPrice,
    offerMode: mode,
    annualPrice: mode === "annualPrice" ? offer : "",
    discountPercent: mode === "discount" ? offer : "",
    monthsFree: mode === "monthsFree" ? offer : "",
    monthlyChurnPercent: draft.monthlyChurnPercent,
    annualRenewalPercent: draft.annualRenewalPercent,
    feePreset: draft.feePreset,
    feePercent: draft.feePreset === "none" ? "" : draft.feePercent,
    feeFixed: draft.feePreset === "none" ? "" : draft.feeFixed,
  };
}

function compute(draft: Draft): { shown: Shown } | { errors: AnnualPlanErrors } {
  const result = calculateAnnualPlanDiscount(engineInput(draft, draft.offerMode, draft.offer));
  if (result.status === "invalid") return { errors: result.errors };
  const ladder: LadderRow[] = [];
  const own = result.values.offer.annualPriceCents;
  for (const rung of RUNGS) {
    const row = calculateAnnualPlanDiscount(engineInput(draft, rung.mode, rung.value));
    if (row.status !== "valid") continue;
    ladder.push({
      id: rung.id,
      label: rung.label,
      yours: row.values.offer.annualPriceCents === own,
      values: row.values,
    });
  }
  if (!ladder.some((row) => row.yours)) {
    ladder.push({
      id: "yours",
      label: `Your offer (${tenths(result.values.offer.discount.tenths)} off)`,
      yours: true,
      values: result.values,
    });
    ladder.sort(
      (a, b) => Number(b.values.offer.annualPriceCents) - Number(a.values.offer.annualPriceCents),
    );
  }
  return { shown: { draft, values: result.values, ladder } };
}

/** The net (after fees) or gross gain of annual over monthly at one horizon. */
function gain(result: AnnualPlanHorizonResult | undefined) {
  if (!result?.annual) return null;
  const annual = result.annual.fee?.netCents ?? result.annual.grossCents;
  const monthly = result.monthly.fee?.netCents ?? result.monthly.grossCents;
  return { annual, monthly, difference: annual - monthly };
}

export function AnnualPlanDiscountCalculatorClient() {
  const [draft, setDraft] = useState<Draft>(EMPTY);
  const [errors, setErrors] = useState<AnnualPlanErrors>({});
  const [shown, setShown] = useState<Shown | null>(null);
  const [stale, setStale] = useState(false);
  const [horizon, setHorizon] = useState<AnnualPlanHorizon>(12);

  const dirty = [
    draft.monthlyPrice,
    draft.offer,
    draft.monthlyChurnPercent,
    draft.annualRenewalPercent,
  ].some((value) => value.trim() !== "");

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
    if (!next.annualRenewalPercent.trim()) setHorizon(12);
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    run(draft);
  }

  function tryPreset() {
    setDraft(PRESET);
    setHorizon(12);
    run(PRESET);
  }

  function reset() {
    setDraft(EMPTY);
    setErrors({});
    setShown(null);
    setStale(false);
    setHorizon(12);
  }

  function pickFee(value: string | null) {
    if (value === "none" || value === "custom") {
      update({ feePreset: value, feePercent: "", feeFixed: "" });
      return;
    }
    const preset = ANNUAL_PLAN_FEE_PRESETS.find((item) => item.id === value);
    if (preset) {
      update({
        feePreset: preset.id,
        feePercent: String(Number(preset.percentHundredths) / 100),
        feeFixed: (Number(preset.fixedCents) / 100).toFixed(2),
      });
    }
  }

  const offerError = errors[OFFER_FIELDS[draft.offerMode]];
  const canLookAhead = (shown?.values.comparison?.annualRenewalHundredths ?? null) !== null;

  return (
    <div className="grid gap-10 border-t border-line pt-7 @3xl:grid-cols-[18.5rem_minmax(0,1fr)] @3xl:gap-10">
      <form
        className="flex min-w-0 flex-col gap-4 @3xl:border-r @3xl:border-line @3xl:pr-8"
        noValidate
        onSubmit={submit}
      >
        <NumberField
          error={errors.monthlyPrice ?? errors.currency}
          label="Monthly price"
          onChange={(event) => update({ monthlyPrice: event.target.value })}
          onUnitChange={(unit) => {
            if (isCurrency(unit)) update({ currency: unit });
          }}
          placeholder="49"
          unitValue={draft.currency}
          units={UNITS}
          value={draft.monthlyPrice}
        />

        <div className="flex flex-col gap-2">
          <ChoiceGroup
            choices={[
              { value: "monthsFree", label: "Months free" },
              { value: "discount", label: "% off" },
              { value: "annualPrice", label: "Price" },
            ]}
            label="Annual offer"
            look="segmented"
            onChange={(value) => {
              if (value === "monthsFree" || value === "discount" || value === "annualPrice") {
                update({ offerMode: value, offer: "" });
              }
            }}
            value={draft.offerMode}
          />
          <NumberField
            error={offerError}
            hideLabel
            label={
              draft.offerMode === "monthsFree"
                ? "Months free"
                : draft.offerMode === "discount"
                  ? "Discount"
                  : "Annual price"
            }
            onChange={(event) => update({ offer: event.target.value })}
            placeholder={
              draft.offerMode === "monthsFree" ? "2" : draft.offerMode === "discount" ? "20" : "490"
            }
            unit={
              draft.offerMode === "monthsFree"
                ? "months"
                : draft.offerMode === "discount"
                  ? "%"
                  : `${draft.currency} / yr`
            }
            value={draft.offer}
          />
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <NumberField
            error={errors.monthlyChurnPercent}
            label="Monthly churn"
            onChange={(event) => update({ monthlyChurnPercent: event.target.value })}
            placeholder="5"
            unit="%"
            value={draft.monthlyChurnPercent}
          />
          <NumberField
            error={errors.annualRenewalPercent}
            label={
              <span>
                Renewal <span className="font-normal text-faint">opt.</span>
              </span>
            }
            onChange={(event) => update({ annualRenewalPercent: event.target.value })}
            placeholder="70"
            unit="%"
            value={draft.annualRenewalPercent}
          />
        </div>

        <Select
          className="w-full"
          error={errors.feePreset}
          label="Payment fees"
          onChange={pickFee}
          options={FEE_OPTIONS}
          value={draft.feePreset}
        />
        {draft.feePreset !== "none" ? (
          <div className="grid grid-cols-2 gap-2.5">
            <NumberField
              error={errors.feePercent}
              label="Fee %"
              onChange={(event) => update({ feePercent: event.target.value })}
              placeholder="2.9"
              unit="%"
              value={draft.feePercent}
            />
            <NumberField
              error={errors.feeFixed}
              label="Per charge"
              onChange={(event) => update({ feeFixed: event.target.value })}
              placeholder="0.30"
              unit={draft.currency}
              value={draft.feeFixed}
            />
          </div>
        ) : null}

        {errors.form ? <p className="text-xs text-danger">{errors.form}</p> : null}

        <div className="flex items-center gap-2 pt-1">
          <Button className="flex-1" type="submit" variant="primary">
            Compare plans
          </Button>
          {dirty || shown ? (
            <Button onClick={reset} size="md" type="button" variant="ghost">
              Reset
            </Button>
          ) : null}
        </div>
      </form>

      <section aria-label="Annual plan discount result" className="min-w-0">
        {stale ? (
          <StatusMessage className="mb-4" tone="neutral">
            Inputs changed. Click Compare plans to update.
          </StatusMessage>
        ) : null}

        {!shown ? (
          <div className="py-6 @3xl:py-12">
            <EmptyState
              action={
                <Button onClick={tryPreset} size="sm" variant="secondary">
                  Try $49/mo, 2 months free, 5% churn
                </Button>
              }
              description="Whether your annual discount earns more than monthly billing after churn and payment fees, and the most you can safely give away."
              title="Enter your monthly price and annual offer"
            />
          </div>
        ) : (
          <div className={cx("flex flex-col gap-6 transition-opacity", stale && "opacity-60")}>
            {shown.values.comparison ? (
              <ChoiceGroup
                choices={[
                  { value: "12", label: "12 mo" },
                  { value: "24", label: "24 mo", disabled: !canLookAhead },
                  { value: "36", label: "36 mo", disabled: !canLookAhead },
                ]}
                className="max-w-xs"
                hint={canLookAhead ? undefined : "Add a renewal rate to look past year one."}
                label="Horizon"
                look="segmented"
                onChange={(value) => {
                  const months = Number(value);
                  if (months === 12 || months === 24 || months === 36) setHorizon(months);
                }}
                value={String(horizon)}
              />
            ) : null}
            <Result horizon={horizon} shown={shown} />
          </div>
        )}
      </section>
    </div>
  );
}

function Result({ shown, horizon }: { shown: Shown; horizon: AnnualPlanHorizon }) {
  const { values, ladder } = shown;
  const currency = values.currency;
  const offer = values.offer;
  const comparison = values.comparison;
  const at = comparison?.horizons.find((item) => item.months === horizon);
  const g = gain(at);
  const net = values.fee !== null;
  const feeName =
    values.fee === null
      ? null
      : (ANNUAL_PLAN_FEE_PRESETS.find((item) => item.id === values.fee?.preset)?.label ??
        "your fees");

  const savings = `${money(offer.customerSavingsCents, currency)} (${tenths(offer.discount.tenths)} off, ${(Number(offer.monthsFree.tenths) / 10).toFixed(1).replace(/\.0$/, "")} mo free)`;

  const verdict = (row: LadderRow): { tone: BadgeTone; text: string } => {
    const d = gain(row.values.comparison?.horizons.find((item) => item.months === horizon));
    if (!d) return { tone: "neutral", text: "—" };
    if (d.difference > 0n) return { tone: "success", text: "Pays off" };
    if (d.difference === 0n) return { tone: "neutral", text: "Break-even" };
    return { tone: "danger", text: "Over-discounted" };
  };

  const fees = (item: AnnualPlanHorizonResult | undefined) =>
    item?.annual?.fee && item.monthly.fee
      ? item.monthly.fee.feesCents - item.annual.fee.feesCents
      : null;
  const feesSaved = fees(at);

  return (
    <>
      {g && at ? (
        <PrimaryResult
          label={`${horizon}-month ${net ? "net" : "cash"} gain per annual switch (${money(offer.annualPriceCents, currency)}/yr)`}
          lead={
            g.monthly > 0n
              ? `${g.difference >= 0n ? "+" : "−"}${Math.abs((Number(g.difference) / Number(g.monthly)) * 100).toFixed(1)}% ${g.difference >= 0n ? "more" : "less"} ${net ? "net " : ""}cash than a monthly customer who churns at ${Number(comparison?.monthlyChurnHundredths ?? 0n) / 100}%.`
              : undefined
          }
          tone={g.difference < 0n ? "danger" : "accent"}
          value={signedMoney(g.difference, currency)}
        />
      ) : (
        <PrimaryResult
          label={`Extra cash upfront per annual switch (${money(offer.annualPriceCents, currency)}/yr)`}
          lead={`Customer saves ${savings}. Add monthly churn to see if the discount pays off.`}
          tone="accent"
          value={signedMoney(values.upfront.differenceCents, currency)}
        />
      )}

      <Stats
        items={[
          {
            label: "Max safe discount",
            value: at?.breakEvenDiscount ? (
              <span
                className={
                  offer.discount.tenths > at.breakEvenDiscount.tenths ? "text-danger" : undefined
                }
              >
                {tenths(at.breakEvenDiscount.tenths)}
              </span>
            ) : (
              "—"
            ),
            note: at?.breakEvenDiscount ? "Above this, monthly wins" : "Needs churn",
          },
          {
            label: "Customer saves",
            value: money(offer.customerSavingsCents, currency),
            note: `${tenths(offer.discount.tenths)} off list`,
          },
          {
            label: "Effective / mo",
            value: money(offer.mrr.annualPlan.cents, currency),
            note: `vs ${money(offer.monthlyPriceCents, currency)} monthly`,
          },
          {
            label: "Fees saved",
            value: feesSaved !== null ? money(feesSaved, currency) : "—",
            note: feesSaved !== null ? `Fewer charges, ${horizon} mo` : "No fees set",
          },
        ]}
      />

      {g && at?.annual ? (
        <div className="flex flex-col gap-2">
          <span className="text-sm text-muted">
            Expected {net ? "net " : ""}cash per customer, {horizon} months
            {feeName ? ` · after ${feeName}` : ""}
          </span>
          <BarList
            look="fill"
            rows={[
              {
                label: `Annual plan (${at.annual.expectedChargesHundredths === 100n ? "1 charge" : `${(Number(at.annual.expectedChargesHundredths) / 100).toFixed(2)} charges`})`,
                value: Number(g.annual),
                display: money(g.annual, currency),
              },
              {
                label: `Monthly plan (${(Number(at.monthly.expectedChargesHundredths) / 100).toFixed(1)} paid months)`,
                value: Number(g.monthly),
                display: money(g.monthly, currency),
                muted: true,
              },
            ]}
          />
        </div>
      ) : null}

      {comparison && !at?.annual ? (
        <StatusMessage tone="neutral">
          Add an annual renewal rate to compare past the first year.
        </StatusMessage>
      ) : null}

      <DataTable
        columns={[
          {
            key: "label",
            label: "Discount",
            value: (row: LadderRow) => row.label,
            render: (row: LadderRow) => (
              <span className={cx(row.yours && "font-medium text-accent-text")}>
                {row.label}
                {row.yours ? <span className="text-xs text-faint"> · yours</span> : null}
              </span>
            ),
          },
          {
            key: "price",
            label: "Annual price",
            type: "number",
            value: (row: LadderRow) => Number(row.values.offer.annualPriceCents),
            format: (value) => money(value, currency),
          },
          {
            key: "monthly",
            label: "Eff. / mo",
            type: "number",
            value: (row: LadderRow) => Number(row.values.offer.mrr.annualPlan.cents),
            format: (value) => money(value, currency),
            hideBelow: "sm",
          },
          {
            key: "net",
            label: `vs monthly, ${horizon} mo`,
            type: "number",
            value: (row: LadderRow) => {
              const d = gain(
                row.values.comparison?.horizons.find((item) => item.months === horizon),
              );
              return d ? Number(d.difference) : null;
            },
            format: (value) => signedMoney(value, currency),
          },
          {
            key: "verdict",
            label: "Verdict",
            render: (row: LadderRow) => {
              const v = verdict(row);
              return v.text === "—" ? (
                <span className="text-faint">—</span>
              ) : (
                <StatusDot tone={v.tone}>{v.text}</StatusDot>
              );
            },
            hideBelow: "sm",
          },
        ]}
        label="Annual discount ladder"
        rowKey="id"
        rows={ladder}
      />

      <div className="flex flex-wrap items-center justify-between gap-2 text-[0.8125rem]">
        <span className="text-faint">
          Monthly cash assumes churn stays flat. Fee presets are US card rates in USD.
        </span>
        <Link
          className="text-muted underline decoration-line-strong underline-offset-4 hover:text-fg"
          href="/customer-lifetime-value-calculator"
        >
          Check lifetime value →
        </Link>
      </div>
    </>
  );
}
