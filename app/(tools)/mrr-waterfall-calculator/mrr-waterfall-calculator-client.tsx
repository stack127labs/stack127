"use client";

import Link from "next/link";
import { type FormEvent, useEffect, useState } from "react";
import { ActionButton } from "@/components/ui/action-button";
import { type WaterfallBarItem, WaterfallBars } from "@/components/ui/bars";
import { Button } from "@/components/ui/button";
import { DataTable } from "@/components/ui/data-table";
import { EmptyState } from "@/components/ui/empty-state";
import { NumberField } from "@/components/ui/number-field";
import { PrimaryResult, Stats } from "@/components/ui/results";
import { StatusMessage, type Tone } from "@/components/ui/status-message";
import { cx } from "@/components/ui/styles";
import { TextField } from "@/components/ui/text-field";
import {
  calculateMrrWaterfall,
  MRR_WATERFALL_CURRENCIES,
  type MrrWaterfallCurrency,
  type MrrWaterfallErrors,
  type MrrWaterfallStage,
  type MrrWaterfallValues,
} from "@/lib/mrr-waterfall-calculator/engine";

type Draft = {
  month: string;
  currency: MrrWaterfallCurrency;
  startingMrr: string;
  newMrr: string;
  expansionMrr: string;
  reactivationMrr: string;
  contractionMrr: string;
  churnedMrr: string;
};

type AmountKey = Exclude<keyof Draft, "month" | "currency">;

const UNITS = MRR_WATERFALL_CURRENCIES.map((code) => ({ value: code, label: code }));

const EMPTY: Draft = {
  month: "",
  currency: "USD",
  startingMrr: "",
  newMrr: "",
  expansionMrr: "",
  reactivationMrr: "",
  contractionMrr: "",
  churnedMrr: "",
};

const PRESET: Draft = {
  ...EMPTY,
  startingMrr: "50000",
  newMrr: "8500",
  expansionMrr: "3200",
  reactivationMrr: "600",
  contractionMrr: "900",
  churnedMrr: "2400",
};

const TICKS: Record<string, string> = {
  startingMrr: "Start",
  newMrr: "New",
  expansionMrr: "Expand",
  reactivationMrr: "React.",
  contractionMrr: "Contr.",
  churnedMrr: "Churn",
};

function isCurrency(value: unknown): value is MrrWaterfallCurrency {
  return (
    typeof value === "string" && (MRR_WATERFALL_CURRENCIES as readonly string[]).includes(value)
  );
}

function thisMonth() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
}

function monthName(month: string) {
  const [year, number] = month.split("-").map(Number);
  return new Date(year, number - 1, 1).toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
  });
}

function money(cents: number, currency: string, digits?: number) {
  const fraction = digits ?? (Math.round(cents) % 100 === 0 ? 0 : 2);
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    minimumFractionDigits: fraction,
    maximumFractionDigits: fraction,
  }).format(cents / 100);
}

function compact(cents: number, currency: string) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    notation: "compact",
    minimumFractionDigits: Math.abs(cents) >= 100_000 ? 1 : 0,
    maximumFractionDigits: 1,
  }).format(cents / 100);
}

const signed = (cents: number, format: (value: number) => string) =>
  `${cents < 0 ? "−" : "+"}${format(Math.abs(cents))}`;

const pct = (value: number) => `${(Math.round(value * 1000) / 10).toFixed(1)}%`;

type Health = {
  gains: number;
  losses: number;
  quickRatio: number | null;
  growth: number | null;
  grossChurn: number | null;
  nrr: number | null;
};

function health(values: MrrWaterfallValues): Health {
  const step = (id: string) => values.steps.find((item) => item.id === id)?.signedCents ?? 0;
  const gains = step("newMrr") + step("expansionMrr") + step("reactivationMrr");
  const losses = -(step("contractionMrr") + step("churnedMrr"));
  const start = values.startingCents;
  return {
    gains,
    losses,
    quickRatio: losses > 0 ? gains / losses : null,
    growth: start > 0 ? values.netNewCents / start : null,
    grossChurn: start > 0 ? losses / start : null,
    nrr: start > 0 ? (start + step("expansionMrr") - losses) / start : null,
  };
}

function verdict(h: Health, netNew: number): { tone: Tone; text: string } {
  if (h.gains === 0 && h.losses === 0) return { tone: "neutral", text: "No movement this month." };
  if (h.quickRatio === null) {
    return { tone: "success", text: "No churn or contraction this month. Every dollar stuck." };
  }
  if (h.quickRatio >= 4) {
    return {
      tone: "success",
      text: `Quick ratio ${h.quickRatio.toFixed(2)}×: efficient growth. You add over 4 dollars for each 1 you lose.`,
    };
  }
  if (h.quickRatio >= 1) {
    return {
      tone: "warning",
      text: `Quick ratio ${h.quickRatio.toFixed(2)}×: growing, but losses eat ${pct(h.losses / h.gains)} of what you add. Aim for 4× or more.`,
    };
  }
  return {
    tone: "danger",
    text: `Quick ratio ${h.quickRatio.toFixed(2)}×: you lost more MRR than you added${netNew < 0 ? ", so MRR shrank" : ""}. Fix churn before pushing acquisition.`,
  };
}

export function MrrWaterfallCalculatorClient() {
  const [draft, setDraft] = useState<Draft>(EMPTY);
  const [errors, setErrors] = useState<MrrWaterfallErrors>({});
  const [shown, setShown] = useState<MrrWaterfallValues | null>(null);
  const [stale, setStale] = useState(false);

  const dirty = (Object.keys(EMPTY) as (keyof Draft)[]).some(
    (key) => key !== "currency" && draft[key].trim() !== "",
  );

  function update(patch: Partial<Draft>) {
    setDraft((current) => ({ ...current, ...patch }));
    if (shown) setStale(true);
  }

  function run(next: Draft) {
    const result = calculateMrrWaterfall({ ...next, month: next.month.trim() || thisMonth() });
    if (result.status === "invalid") {
      setErrors(result.errors);
      return;
    }
    setErrors({});
    setShown(result.values);
    setStale(false);
  }

  // Handoff from the MRR calculator: ?start=20275 prefills starting MRR without calculating.
  useEffect(() => {
    const params = new URL(window.location.href).searchParams;
    const start = params.get("start");
    if (!start || !/^\d+(?:\.\d{1,2})?$/.test(start)) return;
    const currency = params.get("currency");
    setDraft({ ...EMPTY, startingMrr: start, currency: isCurrency(currency) ? currency : "USD" });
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

  const amount = (key: AmountKey, label: string, placeholder: string, optional?: boolean) => (
    <NumberField
      error={errors[key]}
      label={
        optional ? (
          <span>
            {label} <span className="font-normal text-faint">0 if none</span>
          </span>
        ) : (
          label
        )
      }
      onChange={(event) => update({ [key]: event.target.value })}
      placeholder={placeholder}
      value={draft[key]}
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
          error={errors.startingMrr ?? errors.currency}
          label="Starting MRR"
          onChange={(event) => update({ startingMrr: event.target.value })}
          onUnitChange={(unit) => {
            if (isCurrency(unit)) update({ currency: unit });
          }}
          placeholder="50000"
          unitValue={draft.currency}
          units={UNITS}
          value={draft.startingMrr}
        />

        <div className="grid grid-cols-2 gap-2.5">
          {amount("newMrr", "+ New", "8500")}
          {amount("expansionMrr", "+ Expansion", "3200")}
        </div>
        {amount("reactivationMrr", "+ Reactivation", "600", true)}
        <div className="grid grid-cols-2 gap-2.5">
          {amount("contractionMrr", "− Contraction", "900")}
          {amount("churnedMrr", "− Churned", "2400")}
        </div>

        <TextField
          error={errors.month}
          hint="YYYY-MM. Leave empty for this month."
          inputMode="numeric"
          label={
            <span>
              Month <span className="font-normal text-faint">optional</span>
            </span>
          }
          onChange={(event) => update({ month: event.target.value })}
          placeholder="YYYY-MM"
          value={draft.month}
        />

        <div className="flex items-center gap-2 pt-1">
          <Button className="flex-1" type="submit" variant="primary">
            Build MRR bridge
          </Button>
          {dirty || shown ? (
            <Button onClick={reset} size="md" type="button" variant="ghost">
              Reset
            </Button>
          ) : null}
        </div>
      </form>

      <section aria-label="MRR waterfall result" className="min-w-0">
        {stale ? (
          <StatusMessage className="mb-4" tone="neutral">
            Inputs changed. Click Build MRR bridge to update.
          </StatusMessage>
        ) : null}

        {!shown ? (
          <div className="py-6 @3xl:py-12">
            <EmptyState
              action={
                <Button onClick={tryPreset} size="sm" variant="secondary">
                  Try $50K start, +$8.5K new, −$2.4K churn
                </Button>
              }
              description="Ending MRR, net new MRR, quick ratio and churn, with every dollar gained and lost in one bridge chart."
              title="Enter this month's MRR movements"
            />
          </div>
        ) : (
          <Result stale={stale} values={shown} />
        )}
      </section>
    </div>
  );
}

function Result({ values, stale }: { values: MrrWaterfallValues; stale: boolean }) {
  const currency = values.currency;
  const short = (cents: number) => compact(cents, currency);
  const full = (cents: number) => money(cents, currency);
  const h = health(values);
  const call = verdict(h, values.netNewCents);

  const items: WaterfallBarItem[] = [
    {
      id: "start",
      label: "Starting MRR",
      tick: "Start",
      value: values.startingCents / 100,
      display: short(values.startingCents),
      kind: "total",
    },
    ...values.steps
      .filter((step) => step.signedCents !== 0 || step.id !== "reactivationMrr")
      .map(
        (step): WaterfallBarItem => ({
          id: step.id,
          label: step.label,
          tick: TICKS[step.id],
          value: step.signedCents / 100,
          display: signed(step.signedCents, short),
          kind: step.signedCents < 0 ? "negative" : "positive",
        }),
      ),
    {
      id: "end",
      label: "Ending MRR",
      tick: "End",
      value: values.endingCents / 100,
      display: short(values.endingCents),
      kind: "total",
      highlight: true,
    },
  ];

  const tableRows = [
    ...values.stages,
    {
      id: "endingMrr",
      label: "Ending MRR",
      signedCents: values.netNewCents,
      balanceCents: values.endingCents,
    },
  ];

  const summary = [
    `MRR ${monthName(values.month)}: ${short(values.startingCents)} → ${short(values.endingCents)} (${signed(values.netNewCents, short)} net new${h.growth !== null ? `, ${signed(Math.round(h.growth * 1000), (v) => `${(v / 10).toFixed(1)}%`)} MoM` : ""})`,
    values.steps.map((step) => `${signed(step.signedCents, short)} ${TICKS[step.id]}`).join(" · ") +
      (h.quickRatio !== null ? ` · Quick ratio ${h.quickRatio.toFixed(2)}×` : ""),
  ].join("\n");

  return (
    <div className={cx("flex flex-col gap-6 transition-opacity", stale && "opacity-60")}>
      <PrimaryResult
        label={`Ending MRR · ${monthName(values.month)}`}
        lead={
          h.growth !== null
            ? `${signed(values.netNewCents, full)} net new MRR, ${h.growth >= 0 ? "+" : "−"}${pct(Math.abs(h.growth))} on ${full(values.startingCents)}.`
            : `${signed(values.netNewCents, full)} net new MRR.`
        }
        tone={values.netNewCents < 0 ? "danger" : "accent"}
        value={full(values.endingCents)}
      />

      <Stats
        items={[
          {
            label: "Net new MRR",
            value: (
              <span className={values.netNewCents < 0 ? "text-danger" : "text-success"}>
                {signed(values.netNewCents, full)}
              </span>
            ),
            note: `${short(h.gains)} in · ${short(h.losses)} out`,
          },
          {
            label: "Quick ratio",
            value: h.quickRatio !== null ? `${h.quickRatio.toFixed(2)}×` : "No losses",
            note: "Gains ÷ losses · 4× is great",
          },
          {
            label: "Gross MRR churn",
            value: h.grossChurn !== null ? pct(h.grossChurn) : "—",
            note: "Churn + contraction",
          },
          {
            label: "Net retention",
            value: h.nrr !== null ? pct(h.nrr) : "—",
            note: "Existing MRR kept, monthly",
          },
        ]}
      />

      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
          <span className="text-muted">
            MRR bridge ({short(values.startingCents)} → {short(values.endingCents)})
          </span>
          <span className="tabular font-mono text-xs text-faint">
            {signed(h.gains, short)} added · {signed(-h.losses, short)} lost
          </span>
        </div>
        <WaterfallBars
          height={150}
          items={items}
          label={`MRR bridge for ${monthName(values.month)}, from ${full(values.startingCents)} to ${full(values.endingCents)}`}
        />
      </div>

      <StatusMessage tone={call.tone}>{call.text}</StatusMessage>

      <DataTable
        columns={[
          { key: "label", label: "Movement", value: (row: MrrWaterfallStage) => row.label },
          {
            key: "change",
            label: "Change",
            type: "number",
            value: (row: MrrWaterfallStage) => row.signedCents,
            render: (row: MrrWaterfallStage) =>
              row.signedCents === null ? (
                <span className="text-faint">—</span>
              ) : (
                <span
                  className={cx(
                    "tabular font-mono",
                    row.signedCents < 0 ? "text-danger" : row.signedCents > 0 && "text-success",
                  )}
                >
                  {signed(row.signedCents, full)}
                </span>
              ),
          },
          {
            key: "share",
            label: "% of start",
            type: "number",
            value: (row: MrrWaterfallStage) =>
              row.signedCents === null || values.startingCents === 0
                ? null
                : row.signedCents / values.startingCents,
            format: (value) => `${value < 0 ? "−" : "+"}${pct(Math.abs(value))}`,
            hideBelow: "sm",
          },
          {
            key: "balance",
            label: "Running MRR",
            type: "number",
            value: (row: MrrWaterfallStage) => row.balanceCents,
            format: full,
          },
        ]}
        label="MRR movements"
        rowKey="id"
        rows={tableRows}
      />

      <div className="flex flex-wrap items-center justify-between gap-3 text-[0.8125rem]">
        <ActionButton kind="copy" label="Copy investor summary" text={summary} variant="ghost" />
        <Link
          className="text-muted underline decoration-line-strong underline-offset-4 hover:text-fg"
          href="/net-revenue-retention-calculator"
        >
          Check net revenue retention →
        </Link>
      </div>
    </div>
  );
}
