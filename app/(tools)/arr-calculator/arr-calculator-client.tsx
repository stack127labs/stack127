"use client";

import type { EChartsOption } from "echarts";
import Link from "next/link";
import { type FormEvent, useEffect, useMemo, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Chart, type ChartSeries } from "@/components/ui/chart";
import { ChoiceGroup } from "@/components/ui/choices";
import { DataTable } from "@/components/ui/data-table";
import { EmptyState } from "@/components/ui/empty-state";
import { NumberField } from "@/components/ui/number-field";
import { RepeatableList } from "@/components/ui/repeatable-list";
import { PrimaryResult, Stats } from "@/components/ui/results";
import { StatusMessage } from "@/components/ui/status-message";
import { cx } from "@/components/ui/styles";
import { TextField } from "@/components/ui/text-field";
import { ARR_CURRENCIES, type ArrCurrency, calculateArr } from "@/lib/arr-calculator/engine";
import {
  parseMoneyCents,
  parsePercentHundredths,
  parseWholeNumber,
  SAAS_ECONOMICS_MAX_MONEY_CENTS,
} from "@/lib/saas-economics/shared";

type Mode = "mrr" | "acv";
type Contract = { id: string; name: string; value: string; years: string };
type Draft = {
  mode: Mode;
  mrr: string;
  contracts: Contract[];
  growth: string;
  churn: string;
  milestone: string;
  currency: ArrCurrency;
};

type ContractErrors = Partial<Record<"value" | "years", string>>;
type Errors = Partial<Record<"mrr" | "growth" | "churn" | "milestone" | "contracts", string>> & {
  rows?: Record<string, ContractErrors>;
};

type ContractRow = { id: string; name: string; tcvCents: number; years: number; acvCents: number };

type Shown = {
  currency: ArrCurrency;
  mode: Mode;
  arrCents: number;
  mrrCents: number;
  contracts: ContractRow[];
  /** Net monthly rate as a fraction (growth − churn), or null when no growth was entered. */
  net: number | null;
  growthPct: number | null;
  churnPct: number | null;
  milestoneCents: number | null;
};

const UNITS = ARR_CURRENCIES.map((code) => ({ value: code, label: code }));
const MULTIPLES = [
  { multiple: 3, label: "Bootstrapped", note: "Slow growth, steady cash" },
  { multiple: 5, label: "Healthy SaaS", note: "Typical private range" },
  { multiple: 8, label: "High growth", note: "Fast, efficient growth" },
];

const blankContract = (id: string): Contract => ({ id, name: "", value: "", years: "" });

const EMPTY: Draft = {
  mode: "mrr",
  mrr: "",
  contracts: [blankContract("deal-1")],
  growth: "",
  churn: "",
  milestone: "",
  currency: "USD",
};

const PRESET: Draft = {
  ...EMPTY,
  mrr: "45000",
  growth: "6",
  churn: "1.5",
  milestone: "1000000",
};

const ACV_PRESET: Draft = {
  ...EMPTY,
  mode: "acv",
  contracts: [
    { id: "deal-1", name: "Acme Corp", value: "360000", years: "3" },
    { id: "deal-2", name: "Northwind", value: "96000", years: "2" },
    { id: "deal-3", name: "Globex", value: "54000", years: "1" },
  ],
  growth: "4",
  churn: "1",
  milestone: "500000",
};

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
    maximumFractionDigits: cents >= 100_000_000 ? 2 : 1,
  }).format(cents / 100);
}

function isCurrency(value: unknown): value is ArrCurrency {
  return typeof value === "string" && (ARR_CURRENCIES as readonly string[]).includes(value);
}

function optionalPercent(raw: string): number | null | "invalid" {
  if (!raw.trim()) return null;
  const parsed = parsePercentHundredths(raw, { min: 0n, max: 10000n });
  return parsed.ok ? Number(parsed.value) / 100 : "invalid";
}

function compute(draft: Draft): { shown: Shown } | { errors: Errors } {
  const errors: Errors = {};
  let arrCents = 0;
  let mrrCents = 0;
  const contracts: ContractRow[] = [];

  if (draft.mode === "mrr") {
    const result = calculateArr({ mrr: draft.mrr, currency: draft.currency });
    if (result.status === "invalid") errors.mrr = result.errors.mrr ?? result.errors.currency;
    else {
      arrCents = result.values.annualizedArrCents;
      mrrCents = result.values.mrrCents;
    }
  } else {
    const rows: Record<string, ContractErrors> = {};
    for (const contract of draft.contracts) {
      const value = parseMoneyCents(contract.value, {
        min: 1n,
        max: SAAS_ECONOMICS_MAX_MONEY_CENTS,
      });
      const years = parseWholeNumber(contract.years, { min: 1n, max: 10n });
      const rowErrors: ContractErrors = {};
      if (!value.ok) rowErrors.value = "Enter the total contract value.";
      if (!years.ok) rowErrors.years = "1 to 10 years.";
      if (!value.ok || !years.ok) {
        rows[contract.id] = rowErrors;
        continue;
      }
      const tcvCents = Number(value.value);
      const term = Number(years.value);
      const acvCents = Math.round(tcvCents / term);
      contracts.push({
        id: contract.id,
        name: contract.name.trim() || `Contract ${contracts.length + 1}`,
        tcvCents,
        years: term,
        acvCents,
      });
    }
    if (Object.keys(rows).length > 0) errors.rows = rows;
    arrCents = contracts.reduce((sum, row) => sum + row.acvCents, 0);
    mrrCents = Math.round(arrCents / 12);
  }

  const growth = optionalPercent(draft.growth);
  const churn = optionalPercent(draft.churn);
  if (growth === "invalid") errors.growth = "0 to 100%, up to two decimals.";
  if (churn === "invalid") errors.churn = "0 to 100%, up to two decimals.";
  if (churn !== null && churn !== "invalid" && growth === null) {
    errors.growth = "Add growth to project with churn.";
  }

  let milestoneCents: number | null = null;
  if (draft.milestone.trim()) {
    const parsed = parseMoneyCents(draft.milestone, {
      min: 1n,
      max: SAAS_ECONOMICS_MAX_MONEY_CENTS,
    });
    if (parsed.ok) milestoneCents = Number(parsed.value);
    else errors.milestone = "Enter an ARR target above 0.";
  }

  if (Object.keys(errors).length > 0) return { errors };
  const growthPct = typeof growth === "number" ? growth : null;
  const churnPct = typeof churn === "number" ? churn : null;
  return {
    shown: {
      currency: draft.currency,
      mode: draft.mode,
      arrCents,
      mrrCents,
      contracts,
      net: growthPct === null ? null : (growthPct - (churnPct ?? 0)) / 100,
      growthPct,
      churnPct,
      milestoneCents,
    },
  };
}

/** Months until ARR first reaches the target at a steady net monthly rate. */
function monthsToMilestone(arr: number, target: number, net: number): number | "now" | null {
  if (arr >= target) return "now";
  if (arr <= 0 || net <= 0) return null;
  const months = Math.ceil(Math.log(target / arr) / Math.log(1 + net) - 1e-9);
  return Number.isFinite(months) && months <= 600 ? months : null;
}

export function ArrCalculatorClient() {
  const [draft, setDraft] = useState<Draft>(EMPTY);
  const [errors, setErrors] = useState<Errors>({});
  const [shown, setShown] = useState<Shown | null>(null);
  const [stale, setStale] = useState(false);
  const nextRow = useRef(4);

  const dirty =
    draft.mrr.trim() !== "" ||
    draft.growth.trim() !== "" ||
    draft.churn.trim() !== "" ||
    draft.milestone.trim() !== "" ||
    draft.contracts.length > 1 ||
    draft.contracts.some((row) => row.name.trim() || row.value.trim() || row.years.trim());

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

  // Handoff from the MRR calculator: ?mrr=20275&currency=USD prefills and calculates once.
  useEffect(() => {
    const params = new URL(window.location.href).searchParams;
    const mrr = params.get("mrr");
    if (!mrr) return;
    const currency = params.get("currency");
    const next: Draft = { ...EMPTY, mrr, currency: isCurrency(currency) ? currency : "USD" };
    setDraft(next);
    const outcome = compute(next);
    if ("shown" in outcome) setShown(outcome.shown);
  }, []);

  function submit(event: FormEvent) {
    event.preventDefault();
    run(draft);
  }

  function tryPreset(preset: Draft) {
    setDraft(preset);
    run(preset);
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
        <ChoiceGroup
          choices={[
            { value: "mrr", label: "From MRR" },
            { value: "acv", label: "Multi-year ACV" },
          ]}
          hideLabel
          label="Start from"
          look="segmented"
          onChange={(value) => {
            if (value === "mrr" || value === "acv") update({ mode: value });
          }}
          value={draft.mode}
        />

        {draft.mode === "mrr" ? (
          <NumberField
            error={errors.mrr}
            label="Current MRR"
            onChange={(event) => update({ mrr: event.target.value })}
            onUnitChange={(unit) => {
              if (isCurrency(unit)) update({ currency: unit });
            }}
            placeholder="45000"
            unitValue={draft.currency}
            units={UNITS}
            value={draft.mrr}
          />
        ) : (
          <RepeatableList
            addLabel="Add contract"
            itemKey={(row) => row.id}
            items={draft.contracts}
            label="Contracts"
            max={20}
            newItem={() => {
              const id = `deal-${nextRow.current}`;
              nextRow.current += 1;
              return blankContract(id);
            }}
            onChange={(contracts) => update({ contracts })}
            renderItem={(row, index, change) => {
              const rowErrors = errors.rows?.[row.id] ?? {};
              return (
                <div className="grid grid-cols-[minmax(0,1fr)_4.5rem] gap-2 border-b border-line pb-3">
                  <TextField
                    className="col-span-2"
                    hideLabel={index > 0}
                    label="Customer"
                    onChange={(event) => change({ ...row, name: event.target.value })}
                    placeholder={`Contract ${index + 1}`}
                    value={row.name}
                  />
                  <NumberField
                    error={rowErrors.value}
                    label="Total value"
                    onChange={(event) => change({ ...row, value: event.target.value })}
                    placeholder="360000"
                    unit={draft.currency}
                    value={row.value}
                  />
                  <NumberField
                    error={rowErrors.years}
                    inputMode="numeric"
                    label="Years"
                    onChange={(event) => change({ ...row, years: event.target.value })}
                    placeholder="3"
                    value={row.years}
                  />
                </div>
              );
            }}
          />
        )}

        <div className="grid grid-cols-2 gap-2.5">
          <NumberField
            error={errors.growth}
            label="Growth / mo"
            onChange={(event) => update({ growth: event.target.value })}
            placeholder="6"
            unit="%"
            value={draft.growth}
          />
          <NumberField
            error={errors.churn}
            label={
              <span>
                Churn <span className="font-normal text-faint">optional</span>
              </span>
            }
            onChange={(event) => update({ churn: event.target.value })}
            placeholder="1.5"
            unit="%"
            value={draft.churn}
          />
        </div>

        <NumberField
          error={errors.milestone}
          label={
            <span>
              ARR milestone <span className="font-normal text-faint">optional</span>
            </span>
          }
          onChange={(event) => update({ milestone: event.target.value })}
          onUnitChange={
            draft.mode === "acv"
              ? (unit) => {
                  if (isCurrency(unit)) update({ currency: unit });
                }
              : undefined
          }
          placeholder="1000000"
          unit={draft.mode === "mrr" ? draft.currency : undefined}
          unitValue={draft.mode === "acv" ? draft.currency : undefined}
          units={draft.mode === "acv" ? UNITS : undefined}
          value={draft.milestone}
        />

        <div className="flex items-center gap-2 pt-1">
          <Button className="flex-1" type="submit" variant="primary">
            Calculate ARR
          </Button>
          {dirty || shown ? (
            <Button onClick={reset} size="md" type="button" variant="ghost">
              Reset
            </Button>
          ) : null}
        </div>
      </form>

      <section aria-label="ARR result" className="min-w-0">
        {stale ? (
          <StatusMessage className="mb-4" tone="neutral">
            Inputs changed. Click Calculate ARR to update.
          </StatusMessage>
        ) : null}

        {!shown ? (
          <div className="py-6 @3xl:py-12">
            <EmptyState
              action={
                <div className="flex flex-wrap justify-center gap-2">
                  <Button onClick={() => tryPreset(PRESET)} size="sm" variant="secondary">
                    Try $45K MRR growing 6%
                  </Button>
                  <Button onClick={() => tryPreset(ACV_PRESET)} size="sm" variant="ghost">
                    Try 3 multi-year contracts
                  </Button>
                </div>
              }
              description="Current ARR, a 12-month projection, when you hit your next ARR milestone, and what that ARR is worth at common multiples."
              title="Enter your MRR or contracts"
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
  const { currency, arrCents, mrrCents, net, milestoneCents } = shown;

  const projection = useMemo(() => {
    if (net === null) return null;
    return Array.from({ length: 13 }, (_, month) => arrCents * (1 + net) ** month);
  }, [arrCents, net]);

  const format = useMemo(() => (value: number) => compact(value * 100, currency), [currency]);

  const chart = useMemo(() => {
    if (!projection) return null;
    const labels = projection.map((_, month) => (month === 0 ? "Now" : `Mo ${month}`));
    const series: ChartSeries[] = [
      { name: "Projected ARR", values: projection.map((cents) => Math.round(cents) / 100) },
    ];
    const showMilestone =
      milestoneCents !== null &&
      milestoneCents > arrCents &&
      milestoneCents <= (projection.at(-1) ?? 0) * 1.5;
    if (showMilestone) {
      series.push({ name: "Milestone", values: projection.map(() => milestoneCents / 100) });
    }
    // Plain lines, so the milestone never stacks on top of the projection.
    const option: EChartsOption = {
      series: series.map((item, index) =>
        index === 0
          ? {
              name: item.name,
              type: "line",
              data: item.values,
              smooth: 0.25,
              showSymbol: false,
              areaStyle: { opacity: 0.16 },
            }
          : {
              name: item.name,
              type: "line",
              data: item.values,
              showSymbol: false,
              lineStyle: { type: "dashed", width: 1.5 },
            },
      ),
    };
    return { labels, series, option };
  }, [projection, milestoneCents, arrCents]);

  const twelve = projection ? Math.round(projection[12]) : null;
  const eta =
    milestoneCents !== null && net !== null
      ? monthsToMilestone(arrCents, milestoneCents, net)
      : milestoneCents !== null && arrCents >= milestoneCents
        ? "now"
        : null;

  const rows =
    shown.mode === "acv"
      ? null
      : projection
        ? [0, 3, 6, 9, 12].map((month) => ({
            id: `m${month}`,
            label: month === 0 ? "Now" : `Month ${month}`,
            arr: Math.round(projection[month]),
            mrr: Math.round(projection[month] / 12),
            added: Math.round(projection[month] - arrCents),
          }))
        : null;

  return (
    <div className={cx("flex flex-col gap-6 transition-opacity", stale && "opacity-60")}>
      <PrimaryResult
        label="Current ARR"
        lead={
          shown.mode === "mrr"
            ? `${money(mrrCents, currency)} MRR × 12.`
            : `Sum of each contract's yearly value across ${shown.contracts.length} contract${shown.contracts.length === 1 ? "" : "s"}.`
        }
        tone="accent"
        value={money(arrCents, currency)}
      />

      <Stats
        items={[
          { label: "MRR", value: money(mrrCents, currency), note: "ARR ÷ 12" },
          {
            label: "ARR in 12 months",
            value: twelve !== null ? money(twelve, currency, 0) : "—",
            note:
              twelve !== null && net !== null
                ? `Net ${net >= 0 ? "+" : ""}${(net * 100).toFixed(2).replace(/\.?0+$/, "")}% / mo`
                : "Add growth to project",
          },
          {
            label:
              milestoneCents !== null ? `${compact(milestoneCents, currency)} ARR` : "Milestone",
            value:
              eta === "now" ? (
                <span className="text-success">Reached</span>
              ) : typeof eta === "number" ? (
                `${eta} mo`
              ) : milestoneCents !== null && net !== null ? (
                <span className="text-warning">Not at this pace</span>
              ) : (
                "—"
              ),
            note:
              typeof eta === "number"
                ? new Date(
                    new Date().getFullYear(),
                    new Date().getMonth() + eta,
                    1,
                  ).toLocaleDateString("en-US", { month: "short", year: "numeric" })
                : milestoneCents === null
                  ? "Add a milestone"
                  : eta === "now"
                    ? "Already past it"
                    : net === null
                      ? "Add growth to see"
                      : arrCents <= 0
                        ? "Needs starting ARR above 0"
                        : net <= 0
                          ? "Net growth is 0 or less"
                          : "Over 50 years away",
          },
        ]}
      />

      {chart ? (
        <div className="flex flex-col gap-2">
          <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
            <span className="text-muted">Projected ARR, next 12 months</span>
            {twelve !== null ? (
              <span
                className={cx(
                  "tabular font-mono text-xs",
                  twelve >= arrCents ? "text-success" : "text-danger",
                )}
              >
                {twelve >= arrCents ? "+" : "−"}
                {compact(Math.abs(twelve - arrCents), currency)} in 12 mo
              </span>
            ) : null}
          </div>
          <Chart
            format={format}
            height={230}
            label={`Projected ARR over the next 12 months, from ${money(arrCents, currency)}`}
            labels={chart.labels}
            option={chart.option}
            scaled
            series={chart.series}
            type="line"
          />
        </div>
      ) : null}

      <div className="flex flex-col gap-2">
        <span className="text-sm text-muted">What this ARR is worth at common multiples</span>
        <Stats
          items={MULTIPLES.map((item) => ({
            label: `${item.multiple}× · ${item.label}`,
            value: compact(arrCents * item.multiple, currency),
            note: item.note,
          }))}
        />
      </div>

      {shown.mode === "acv" ? (
        <DataTable
          columns={[
            { key: "name", label: "Contract", value: (row: ContractRow) => row.name },
            {
              key: "tcv",
              label: "Total value",
              type: "number",
              value: (row: ContractRow) => row.tcvCents,
              format: (value) => money(value, currency),
              hideBelow: "sm",
            },
            {
              key: "years",
              label: "Term",
              type: "number",
              value: (row: ContractRow) => row.years,
              format: (value) => `${value} yr`,
            },
            {
              key: "acv",
              label: "ACV",
              type: "number",
              value: (row: ContractRow) => row.acvCents,
              format: (value) => money(value, currency),
            },
            {
              key: "share",
              label: "Share",
              type: "number",
              value: (row: ContractRow) => (arrCents > 0 ? row.acvCents / arrCents : 0),
              format: (value) => `${(value * 100).toFixed(1)}%`,
            },
          ]}
          label="ARR by contract"
          rowKey="id"
          rows={shown.contracts}
        />
      ) : rows ? (
        <DataTable
          columns={[
            { key: "label", label: "When" },
            {
              key: "arr",
              label: "ARR",
              type: "number",
              format: (value) => money(value, currency, 0),
            },
            {
              key: "mrr",
              label: "MRR",
              type: "number",
              format: (value) => money(value, currency, 0),
              hideBelow: "sm",
            },
            {
              key: "added",
              label: "Added",
              type: "number",
              format: (value) => `${value >= 0 ? "+" : "−"}${money(Math.abs(value), currency, 0)}`,
            },
          ]}
          label="ARR projection by quarter"
          rowKey="id"
          rows={rows}
        />
      ) : null}

      <div className="flex flex-wrap items-center justify-between gap-2 text-[0.8125rem]">
        <span className="text-faint">
          Multiples are rough market ranges, not a valuation. Growth is net of churn, compounded
          monthly.
        </span>
        <Link
          className="text-muted underline decoration-line-strong underline-offset-4 hover:text-fg"
          href="/mrr-goal-calculator"
        >
          Plan your next MRR goal →
        </Link>
      </div>
    </div>
  );
}
