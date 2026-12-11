"use client";

import Link from "next/link";
import { type FormEvent, useEffect, useState } from "react";
import { ActionButton } from "@/components/ui/action-button";
import { Button } from "@/components/ui/button";
import { DataTable } from "@/components/ui/data-table";
import { Disclosure } from "@/components/ui/disclosure";
import { EmptyState } from "@/components/ui/empty-state";
import { SplitBar } from "@/components/ui/meter";
import { NumberField } from "@/components/ui/number-field";
import { type BadgeTone, PrimaryResult, Stats, StatusDot } from "@/components/ui/results";
import { StatusMessage } from "@/components/ui/status-message";
import { cx } from "@/components/ui/styles";
import {
  calculateKdpBreakEvenAcos,
  formatKdpBreakEvenAcos,
  type KdpBreakEvenValues,
} from "@/lib/kdp/break-even-acos";

type Draft = {
  price: string;
  royalty: string;
  target: string;
  bonus: string;
  conversion: string;
  cpc: string;
};

type Errors = Partial<Record<keyof Draft, string>>;

type Rung = {
  basisPoints: number;
  label: string;
  yours: boolean;
  breakEven: KdpBreakEvenValues;
  atTarget: KdpBreakEvenValues;
};

type Shown = {
  priceCents: number;
  royaltyCents: number;
  bonusCents: number;
  cpcEntered: boolean;
  breakEven: KdpBreakEvenValues;
  atTarget: KdpBreakEvenValues;
  ladder: Rung[];
};

const EMPTY: Draft = { price: "", royalty: "", target: "", bonus: "", conversion: "", cpc: "" };

const PRESET: Draft = {
  price: "14.99",
  royalty: "5.11",
  target: "1.50",
  bonus: "",
  conversion: "10",
  cpc: "0.42",
};

const RATES: { basisPoints: number; label: string }[] = [
  { basisPoints: 500, label: "Cold traffic" },
  { basisPoints: 800, label: "Below average" },
  { basisPoints: 1000, label: "Typical" },
  { basisPoints: 1200, label: "Good" },
  { basisPoints: 1500, label: "Strong" },
  { basisPoints: 2000, label: "Branded" },
];

const usd = (cents: number | bigint) => {
  const value = Number(cents);
  return `${value < 0 ? "−" : ""}${new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Math.abs(value) / 100)}`;
};

const acos = (tenths: bigint | null) => (tenths === null ? "—" : formatKdpBreakEvenAcos(tenths));

const rateText = (basisPoints: number) =>
  `${(basisPoints / 100).toFixed(2).replace(/\.?0+$/, "")}%`;

/** Dollars with up to two decimals, 0 to $1,000. Blank is null. */
function parseCents(raw: string): number | null | "invalid" {
  const value = raw.trim();
  if (!value) return null;
  const match = /^\$?(\d+)(?:\.(\d{1,2}))?$/.exec(value);
  if (!match || match[1].length > 6) return "invalid";
  const cents = Number(match[1]) * 100 + Number((match[2] ?? "").padEnd(2, "0"));
  return cents <= 100_000 ? cents : "invalid";
}

const money = (cents: number) => (cents / 100).toFixed(2);

function compute(draft: Draft): { shown: Shown } | { errors: Errors } {
  const errors: Errors = {};
  const price = parseCents(draft.price);
  if (price === null || price === "invalid" || price === 0)
    errors.price = "Enter a list price from $0.01 to $1,000.";
  const royalty = parseCents(draft.royalty);
  if (royalty === null || royalty === "invalid")
    errors.royalty = "Enter your royalty per sale, up to $1,000.";
  const bonus = parseCents(draft.bonus);
  if (bonus === "invalid") errors.bonus = "Enter $0 to $1,000 per sale.";
  const target = parseCents(draft.target);
  if (target === "invalid") errors.target = "Enter $0 to $1,000 per sale.";
  if (Object.keys(errors).length) return { errors };

  const royaltyCents = (royalty as number) + ((bonus as number | null) ?? 0);
  if (royaltyCents > 100_000) return { errors: { bonus: "Royalty plus bonus can't pass $1,000." } };
  const targetCents = (target as number | null) ?? 0;
  if (targetCents > royaltyCents) {
    return {
      errors: { target: `Your profit goal is more than the ${usd(royaltyCents)} you earn a sale.` },
    };
  }

  const base = {
    royaltyText: money(royaltyCents),
    cpcText: draft.cpc.trim() || "0",
    salesValueText: money(price as number),
  };
  const conversionText = draft.conversion.trim() || "10";
  const run = (purchaseRateText: string, profitTargetText: string) =>
    calculateKdpBreakEvenAcos({ ...base, purchaseRateText, profitTargetText });

  const breakEven = run(conversionText, "0");
  if (breakEven.status === "invalid") {
    const f = breakEven.fieldErrors;
    return {
      errors: { royalty: f.royalty, conversion: f.purchaseRate, cpc: f.cpc, price: f.salesValue },
    };
  }
  if (breakEven.status === "unavailable") return { errors: { royalty: breakEven.message } };
  if (breakEven.values.purchaseRateBasisPoints === 0)
    return { errors: { conversion: "Enter a conversion rate above 0%." } };
  const atTarget = run(conversionText, money(targetCents));
  if (atTarget.status !== "calculated") return { errors: { target: "Check your profit goal." } };

  const yours = breakEven.values.purchaseRateBasisPoints;
  const rungs = RATES.some((rate) => rate.basisPoints === yours)
    ? RATES
    : [...RATES, { basisPoints: yours, label: "Yours" }].sort(
        (a, b) => a.basisPoints - b.basisPoints,
      );
  const ladder: Rung[] = [];
  for (const rung of rungs) {
    const text = (rung.basisPoints / 100).toFixed(2);
    const be = run(text, "0");
    const tg = run(text, money(targetCents));
    if (be.status !== "calculated" || tg.status !== "calculated") continue;
    ladder.push({
      ...rung,
      yours: rung.basisPoints === yours,
      breakEven: be.values,
      atTarget: tg.values,
    });
  }

  return {
    shown: {
      priceCents: price as number,
      royaltyCents,
      bonusCents: (bonus as number | null) ?? 0,
      cpcEntered: draft.cpc.trim() !== "",
      breakEven: breakEven.values,
      atTarget: atTarget.values,
      ladder,
    },
  };
}

export function KdpBreakEvenAcosCalculatorClient() {
  const [draft, setDraft] = useState<Draft>(EMPTY);
  const [errors, setErrors] = useState<Errors>({});
  const [shown, setShown] = useState<Shown | null>(null);
  const [stale, setStale] = useState(false);

  const dirty = Object.values(draft).some((value) => value.trim() !== "");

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

  // Handoff from the royalty calculator: ?price=14.99&royalty=5.11 prefills and calculates once.
  useEffect(() => {
    const params = new URL(window.location.href).searchParams;
    const price = params.get("price");
    const royalty = params.get("royalty");
    if (!price || !royalty) return;
    const next: Draft = { ...EMPTY, price: price.slice(0, 10), royalty: royalty.slice(0, 10) };
    setDraft(next);
    const outcome = compute(next);
    if ("shown" in outcome) setShown(outcome.shown);
    else setErrors(outcome.errors);
  }, []);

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
        <div className="grid grid-cols-2 gap-2.5">
          <NumberField
            error={errors.price}
            label="List price"
            onChange={(event) => update({ price: event.target.value })}
            placeholder="14.99"
            unit="USD"
            value={draft.price}
          />
          <NumberField
            error={errors.royalty}
            label="Royalty / sale"
            onChange={(event) => update({ royalty: event.target.value })}
            placeholder="5.11"
            unit="USD"
            value={draft.royalty}
          />
        </div>

        <NumberField
          error={errors.target}
          label={
            <span>
              Target profit <span className="font-normal text-faint">optional</span>
            </span>
          }
          onChange={(event) => update({ target: event.target.value })}
          placeholder="1.50"
          unit="USD / sale"
          value={draft.target}
        />

        <div className="grid grid-cols-2 gap-2.5">
          <NumberField
            error={errors.conversion}
            hint="Blank uses 10%."
            label="Conv. rate"
            onChange={(event) => update({ conversion: event.target.value })}
            placeholder="10"
            unit="%"
            value={draft.conversion}
          />
          <NumberField
            error={errors.cpc}
            label={
              <span>
                Current CPC <span className="font-normal text-faint">opt.</span>
              </span>
            }
            onChange={(event) => update({ cpc: event.target.value })}
            placeholder="0.42"
            unit="USD"
            value={draft.cpc}
          />
        </div>

        <Disclosure title="KU & series bonus">
          <NumberField
            error={errors.bonus}
            hint="Extra you earn per ad sale from KU page reads or later books in the series."
            label={
              <span>
                Bonus per sale <span className="font-normal text-faint">optional</span>
              </span>
            }
            onChange={(event) => update({ bonus: event.target.value })}
            placeholder="0.00"
            unit="USD"
            value={draft.bonus}
          />
        </Disclosure>

        <div className="flex items-center gap-2 pt-1">
          <Button className="flex-1" type="submit" variant="primary">
            Calculate ACoS
          </Button>
          {dirty || shown ? (
            <Button onClick={reset} size="md" type="button" variant="ghost">
              Reset
            </Button>
          ) : null}
        </div>
      </form>

      <section aria-label="Break-even ACoS result" className="min-w-0">
        {stale ? (
          <StatusMessage className="mb-4" tone="neutral">
            Inputs changed. Click Calculate ACoS to update.
          </StatusMessage>
        ) : null}

        {!shown ? (
          <div className="py-6 @3xl:py-12">
            <EmptyState
              action={
                <Button onClick={tryPreset} size="sm" variant="secondary">
                  Try $14.99 book, $5.11 royalty, $0.42 CPC
                </Button>
              }
              description="Break-even and target ACoS, the most you can pay per order, and safe CPC bids from 5% to 20% conversion."
              title="Enter your list price and royalty"
            />
          </div>
        ) : (
          <Result shown={shown} stale={stale} />
        )}
      </section>
    </div>
  );
}

function verdict(rung: Rung, targetCents: number): { tone: BadgeTone; text: string } {
  const left = Number(rung.breakEven.modeledAmountLeftCents ?? 0n);
  if (left < 0) return { tone: "danger", text: `Losing ${usd(-left)}` };
  if (left < targetCents) return { tone: "warning", text: `Thin, +${usd(left)}` };
  return { tone: "success", text: `+${usd(left)} / sale` };
}

function Result({ shown, stale }: { shown: Shown; stale: boolean }) {
  const { breakEven, atTarget, priceCents, royaltyCents, bonusCents, cpcEntered, ladder } = shown;
  const beTenths = breakEven.targetAcosTenthsPercent ?? 0n;
  const targetTenths = atTarget.targetAcosTenthsPercent ?? 0n;
  const targetCents = atTarget.profitTargetCents;
  const hasTarget = targetCents > 0;
  const current = cpcEntered ? breakEven.modeledAcosTenthsPercent : null;
  const conv = rateText(breakEven.purchaseRateBasisPoints);
  const roas = royaltyCents > 0 ? `${(priceCents / royaltyCents).toFixed(2)}×` : "—";

  const zone =
    current === null
      ? null
      : current <= (hasTarget ? targetTenths : beTenths)
        ? "Profitable"
        : current <= beTenths
          ? "Thin profit"
          : "Losing money";

  const scale = Math.max(1000, Math.ceil((Number(beTenths) * 1.3) / 100) * 100);
  const segments = [
    ...(hasTarget
      ? [
          {
            label: `Profit target 0–${acos(targetTenths)}`,
            value: Number(targetTenths),
            tone: "success" as const,
          },
          {
            label: `Thin profit ${acos(targetTenths)}–${acos(beTenths)}`,
            value: Number(beTenths - targetTenths),
            tone: "warning" as const,
          },
        ]
      : [
          {
            label: `Profitable 0–${acos(beTenths)}`,
            value: Number(beTenths),
            tone: "success" as const,
          },
        ]),
    {
      label: `Losing money > ${acos(beTenths)}`,
      value: Math.max(0, scale - Number(beTenths)),
      tone: "danger" as const,
    },
  ].filter((segment) => segment.value > 0);

  const summary = [
    `Break-even ACoS: ${acos(beTenths)} (${usd(royaltyCents)} per sale on a ${usd(priceCents)} book)`,
    hasTarget ? `Target ACoS for ${usd(targetCents)} profit: ${acos(targetTenths)}` : null,
    `Max CPC at ${conv} conversion: ${usd(breakEven.maximumCpcCents ?? 0)}${hasTarget ? ` (target ${usd(atTarget.maximumCpcCents ?? 0)})` : ""}`,
    current !== null ? `Current ACoS at ${usd(breakEven.cpcCents)} CPC: ${acos(current)}` : null,
  ]
    .filter(Boolean)
    .join("\n");

  return (
    <div className={cx("flex flex-col gap-6 transition-opacity", stale && "opacity-60")}>
      <PrimaryResult
        label="Break-even ACoS"
        lead={
          hasTarget
            ? `Above this, every ad sale loses money. To keep ${usd(targetCents)} a sale, aim for ${acos(targetTenths)} or lower.`
            : `Above this, every ad sale loses money. You can spend up to ${usd(royaltyCents)} in ads per order.`
        }
        tone="accent"
        value={acos(beTenths)}
      />

      <Stats
        items={[
          {
            label: "Target ACoS",
            value: hasTarget ? acos(targetTenths) : "—",
            note: hasTarget ? `Keeps ${usd(targetCents)} / sale` : "Add a profit goal",
          },
          {
            label: "Max cost / order",
            value: usd(royaltyCents),
            note: hasTarget ? `Target ${usd(atTarget.headroomCents)}` : "Break-even CPA",
          },
          { label: "Break-even ROAS", value: roas, note: "Sales ÷ ad spend" },
          {
            label: `Max CPC @ ${conv}`,
            value: usd(breakEven.maximumCpcCents ?? 0),
            note: hasTarget
              ? `Target ${usd(atTarget.maximumCpcCents ?? 0)}`
              : bonusCents > 0
                ? `Incl. ${usd(bonusCents)} bonus`
                : "Break-even bid",
          },
        ]}
      />

      <SplitBar
        format={(value) => `${(value / 10).toFixed(1)} pts`}
        label={
          current !== null
            ? `ACoS zones · your campaign: ${acos(current)} ACoS, ${zone}`
            : "ACoS zones"
        }
        segments={segments}
      />

      {current !== null && zone === "Losing money" ? (
        <StatusMessage tone="danger">
          At {usd(breakEven.cpcCents)} a click and {conv} conversion, each sale costs{" "}
          {usd(Number(breakEven.modeledClickCostCents ?? 0n))} in clicks, more than the{" "}
          {usd(royaltyCents)} you earn.
        </StatusMessage>
      ) : null}

      <DataTable
        columns={[
          {
            key: "rate",
            label: "Conversion",
            value: (row: Rung) => row.basisPoints,
            render: (row: Rung) => (
              <span className={cx(row.yours && "font-medium text-accent-text")}>
                {rateText(row.basisPoints)}{" "}
                <span className="text-xs text-faint">
                  {row.label}
                  {row.yours && row.label !== "Yours" ? " · yours" : ""}
                </span>
              </span>
            ),
          },
          {
            key: "clicks",
            label: "Clicks / sale",
            type: "number",
            value: (row: Rung) => 10_000 / row.basisPoints,
            format: (value) => value.toFixed(1).replace(/\.0$/, ""),
            hideBelow: "sm",
          },
          {
            key: "be",
            label: "Break-even CPC",
            type: "number",
            value: (row: Rung) => row.breakEven.maximumCpcCents,
            format: usd,
          },
          {
            key: "target",
            label: "Target CPC",
            type: "number",
            value: (row: Rung) => (hasTarget ? row.atTarget.maximumCpcCents : null),
            format: usd,
            hideBelow: "md",
          },
          ...(cpcEntered
            ? [
                {
                  key: "vs",
                  label: `At ${usd(breakEven.cpcCents)} CPC`,
                  value: (row: Rung) => Number(row.breakEven.modeledAmountLeftCents ?? 0n),
                  render: (row: Rung) => {
                    const v = verdict(row, targetCents);
                    return <StatusDot tone={v.tone}>{v.text}</StatusDot>;
                  },
                },
              ]
            : []),
        ]}
        label="Max CPC bid by conversion rate"
        rowKey={(row) => String(row.basisPoints)}
        rows={ladder}
      />

      <div className="flex flex-wrap items-center justify-between gap-3 text-[0.8125rem]">
        <ActionButton kind="copy" label="Copy summary" text={summary} variant="ghost" />
        <Link
          className="text-muted underline decoration-line-strong underline-offset-4 hover:text-fg"
          href="/series-read-through-calculator"
        >
          Count series read-through →
        </Link>
      </div>
    </div>
  );
}
