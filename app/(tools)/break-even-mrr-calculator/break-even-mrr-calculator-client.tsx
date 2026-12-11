"use client";

import Link from "next/link";
import { type FormEvent, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/choices";
import { DataTable } from "@/components/ui/data-table";
import { EmptyState } from "@/components/ui/empty-state";
import { ProgressBar, SplitBar } from "@/components/ui/meter";
import { NumberField } from "@/components/ui/number-field";
import { RepeatableList } from "@/components/ui/repeatable-list";
import { PrimaryResult, Stats } from "@/components/ui/results";
import { Select } from "@/components/ui/select";
import { StatusMessage } from "@/components/ui/status-message";
import { cx } from "@/components/ui/styles";
import { TextField } from "@/components/ui/text-field";
import {
  type BreakEvenMrrCostPeriod,
  type BreakEvenMrrErrors,
  type BreakEvenMrrFixedCostLine,
  type BreakEvenMrrValues,
  type BreakEvenMrrVariableMethod,
  calculateBreakEvenMrr,
} from "@/lib/break-even-mrr-calculator/engine";
import { SAAS_ECONOMICS_CURRENCIES, type SaasEconomicsCurrency } from "@/lib/saas-economics/shared";

type CostRow = { id: string; name: string; amount: string; period: BreakEvenMrrCostPeriod };

type Draft = {
  currency: SaasEconomicsCurrency;
  costs: CostRow[];
  founder: boolean;
  founderSalary: string;
  monthlyArpa: string;
  variableMethod: BreakEvenMrrVariableMethod;
  variableCost: string;
  currentMrr: string;
};

/** The ramen result (all costs) and, when founders are paid, the infra-only result. */
type Shown = { values: BreakEvenMrrValues; infra: BreakEvenMrrValues | null };

const FOUNDER_ID = "founder-salary";
const PERIODS = [
  { value: "month", label: "/ mo" },
  { value: "year", label: "/ yr" },
];
const VARIABLE_UNITS = [
  { value: "perAccount", label: "per customer" },
  { value: "shareOfMrr", label: "% of MRR" },
];
const CURRENCIES = SAAS_ECONOMICS_CURRENCIES.map((code) => ({ value: code, label: code }));

const blankCost = (id: string): CostRow => ({ id, name: "", amount: "", period: "month" });

const EMPTY: Draft = {
  currency: "USD",
  costs: [blankCost("cost-1")],
  founder: false,
  founderSalary: "",
  monthlyArpa: "",
  variableMethod: "perAccount",
  variableCost: "",
  currentMrr: "",
};

const PRESET: Draft = {
  ...EMPTY,
  costs: [
    { id: "cost-1", name: "Servers & SaaS stack", amount: "420", period: "month" },
    { id: "cost-2", name: "Domains & accounting", amount: "1440", period: "year" },
  ],
  founder: true,
  founderSalary: "4500",
  monthlyArpa: "39",
  variableCost: "4.20",
  currentMrr: "3400",
};

function money(cents: bigint | number, currency: string, digits?: number) {
  const value = Number(cents);
  const fraction = digits ?? (Math.round(value) % 100 === 0 ? 0 : 2);
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    minimumFractionDigits: fraction,
    maximumFractionDigits: fraction,
  }).format(value / 100);
}

const pct = (hundredths: bigint | number) => `${(Number(hundredths) / 100).toFixed(1)}%`;
const count = (value: bigint | number) => Number(value).toLocaleString("en-US");

function engineInput(draft: Draft, withFounder: boolean) {
  const costs = draft.costs.map((row) => ({ ...row }));
  if (withFounder && draft.founder) {
    costs.push({
      id: FOUNDER_ID,
      name: "Founder salary",
      amount: draft.founderSalary,
      period: "month",
    });
  }
  return {
    currency: draft.currency,
    fixedCosts: costs,
    monthlyArpa: draft.monthlyArpa,
    variableMethod: draft.variableMethod,
    variableCostPerAccount: draft.variableMethod === "perAccount" ? draft.variableCost : "",
    variableCostSharePercent: draft.variableMethod === "shareOfMrr" ? draft.variableCost : "",
    currentMrr: draft.currentMrr,
  };
}

function compute(draft: Draft): { shown: Shown } | { errors: BreakEvenMrrErrors } {
  const result = calculateBreakEvenMrr(engineInput(draft, true));
  if (result.status === "invalid") return { errors: result.errors };
  const infra = draft.founder ? calculateBreakEvenMrr(engineInput(draft, false)) : null;
  return {
    shown: { values: result.values, infra: infra?.status === "valid" ? infra.values : null },
  };
}

export function BreakEvenMrrCalculatorClient() {
  const [draft, setDraft] = useState<Draft>(EMPTY);
  const [errors, setErrors] = useState<BreakEvenMrrErrors>({});
  const [shown, setShown] = useState<Shown | null>(null);
  const [stale, setStale] = useState(false);
  const nextRow = useRef(3);

  const dirty =
    draft.founder ||
    draft.costs.length > 1 ||
    draft.costs.some((row) => row.name.trim() || row.amount.trim()) ||
    [draft.founderSalary, draft.monthlyArpa, draft.variableCost, draft.currentMrr].some((value) =>
      value.trim(),
    );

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

  const share = draft.variableMethod === "shareOfMrr";

  return (
    <div className="grid gap-10 border-t border-line pt-7 @3xl:grid-cols-[18.5rem_minmax(0,1fr)] @3xl:gap-10">
      <form
        className="flex min-w-0 flex-col gap-4 @3xl:border-r @3xl:border-line @3xl:pr-8"
        noValidate
        onSubmit={submit}
      >
        <div className="flex flex-col gap-1.5">
          <RepeatableList
            addLabel="Add fixed cost"
            itemKey={(row) => row.id}
            items={draft.costs}
            label="Fixed costs"
            max={19}
            newItem={() => {
              const id = `cost-${nextRow.current}`;
              nextRow.current += 1;
              return blankCost(id);
            }}
            onChange={(costs) => update({ costs })}
            renderItem={(row, index, change) => (
              <div className="grid gap-2 border-b border-line pb-3">
                <TextField
                  error={errors[`fixedCosts.${row.id}.name`]}
                  label="Fixed cost"
                  onChange={(event) => change({ ...row, name: event.target.value })}
                  placeholder={index === 0 ? "Servers" : `Cost ${index + 1}`}
                  value={row.name}
                />
                <NumberField
                  error={errors[`fixedCosts.${row.id}.amount`]}
                  hideLabel
                  label="Amount"
                  onChange={(event) => change({ ...row, amount: event.target.value })}
                  onUnitChange={(unit) => {
                    if (unit === "month" || unit === "year") change({ ...row, period: unit });
                  }}
                  placeholder="420"
                  unitValue={row.period}
                  units={PERIODS}
                  value={row.amount}
                />
              </div>
            )}
          />
          {errors.fixedCosts ? <p className="text-xs text-danger">{errors.fixedCosts}</p> : null}
        </div>

        <div className="flex flex-col gap-2.5">
          <Switch
            checked={draft.founder}
            description="Ramen break-even: covers a founder paycheck too."
            label="Pay founders"
            onChange={(event) => update({ founder: event.target.checked })}
          />
          {draft.founder ? (
            <NumberField
              error={errors[`fixedCosts.${FOUNDER_ID}.amount`]}
              label="Founder salary"
              onChange={(event) => update({ founderSalary: event.target.value })}
              placeholder="4500"
              unit={`${draft.currency} / mo`}
              value={draft.founderSalary}
            />
          ) : null}
        </div>

        <div className="grid grid-cols-[minmax(0,1fr)_6.5rem] gap-2.5 border-t border-line pt-4">
          <NumberField
            error={errors.monthlyArpa}
            label={
              share ? (
                <span>
                  ARPA <span className="font-normal text-faint">optional</span>
                </span>
              ) : (
                "ARPA"
              )
            }
            onChange={(event) => update({ monthlyArpa: event.target.value })}
            placeholder="39"
            unit="/ mo"
            value={draft.monthlyArpa}
          />
          <Select
            error={errors.currency}
            label="Currency"
            onChange={(value) => {
              const code = SAAS_ECONOMICS_CURRENCIES.find((item) => item === value);
              if (code) update({ currency: code });
            }}
            options={CURRENCIES}
            value={draft.currency}
          />
        </div>

        <NumberField
          error={share ? errors.variableCostSharePercent : errors.variableCostPerAccount}
          label="Variable cost"
          onChange={(event) => update({ variableCost: event.target.value })}
          onUnitChange={(unit) => {
            if (unit === "perAccount" || unit === "shareOfMrr") {
              update({ variableMethod: unit });
            }
          }}
          placeholder={share ? "10" : "4.20"}
          unitValue={draft.variableMethod}
          units={VARIABLE_UNITS}
          value={draft.variableCost}
        />

        <NumberField
          error={errors.currentMrr}
          label={
            <span>
              Current MRR <span className="font-normal text-faint">optional</span>
            </span>
          }
          onChange={(event) => update({ currentMrr: event.target.value })}
          placeholder="3400"
          value={draft.currentMrr}
        />

        {errors.form ? <p className="text-xs text-danger">{errors.form}</p> : null}

        <div className="flex items-center gap-2 pt-1">
          <Button className="flex-1" type="submit" variant="primary">
            Find break-even
          </Button>
          {dirty || shown ? (
            <Button onClick={reset} size="md" type="button" variant="ghost">
              Reset
            </Button>
          ) : null}
        </div>
      </form>

      <section aria-label="Break-even MRR result" className="min-w-0">
        {stale ? (
          <StatusMessage className="mb-4" tone="neutral">
            Inputs changed. Click Find break-even to update.
          </StatusMessage>
        ) : null}

        {!shown ? (
          <div className="py-6 @3xl:py-12">
            <EmptyState
              action={
                <Button onClick={tryPreset} size="sm" variant="secondary">
                  Try $540 costs + $4.5K salary at $39
                </Button>
              }
              description="The MRR and paying customers you need to cover your costs, with and without a founder salary, and how far you are from it."
              title="List your fixed costs"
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
  const { values, infra } = shown;
  const currency = values.currency;
  const outcome = values.outcome;
  const current = values.current;
  const arpa = values.monthlyArpaCents;
  const contribution = values.contributionPerAccountCents;
  const fixed = Number(values.fixedMonthlyCents);
  const variablePerCustomer =
    arpa !== null && contribution !== null ? Number(arpa) - Number(contribution) : null;

  if (outcome.kind === "noFiniteThreshold") {
    return (
      <div className={cx("flex flex-col gap-6 transition-opacity", stale && "opacity-60")}>
        <PrimaryResult
          label="Break-even MRR"
          lead="Each new customer costs as much as they pay, or more. Growth alone can't cover fixed costs."
          tone="danger"
          value="Not reachable"
        />
        <StatusMessage tone="danger">
          Variable costs are {outcome.contribution === "zero" ? "equal to" : "higher than"} what a
          customer pays. Raise prices or cut per-customer costs first.
        </StatusMessage>
      </div>
    );
  }

  if (outcome.kind === "zeroFixedCosts") {
    return (
      <div className={cx("flex flex-col gap-6 transition-opacity", stale && "opacity-60")}>
        <PrimaryResult
          label="Break-even MRR"
          lead="With no fixed costs, every customer adds profit from day one."
          tone="success"
          value={money(0, currency)}
        />
      </div>
    );
  }

  const breakEven = Number(outcome.breakEvenMrrCents);
  const infraOutcome = infra?.outcome.kind === "finite" ? infra.outcome : null;
  const gap = current?.mrrGapCents ?? null;
  const result = current?.monthlyResultCents ?? null;

  const costRows = values.fixedCosts.map((line) => ({ ...line }));

  return (
    <div className={cx("flex flex-col gap-6 transition-opacity", stale && "opacity-60")}>
      <div className="flex flex-wrap items-end gap-x-10 gap-y-4">
        <PrimaryResult
          label={`${infra ? "Ramen break-even MRR" : "Break-even MRR"} (${money(fixed, currency)} fixed ÷ ${pct(values.contributionRatioHundredths)} margin)`}
          lead={
            outcome.accounts !== null
              ? `${count(outcome.accounts)} paying customers at ${money(arpa ?? 0, currency)}.`
              : "Add ARPA to see how many customers that is."
          }
          tone="accent"
          value={money(breakEven, currency)}
        />
        {infraOutcome ? (
          <div className="flex flex-col gap-1 pb-1">
            <span className="text-xs text-muted">Infra only</span>
            <span className="tabular font-display text-lg font-semibold">
              {money(infraOutcome.breakEvenMrrCents, currency, 0)}
            </span>
            {infraOutcome.accounts !== null ? (
              <span className="text-xs text-faint">{count(infraOutcome.accounts)} customers</span>
            ) : null}
          </div>
        ) : null}
      </div>

      {current ? (
        <ProgressBar
          label={`Current progress (${money(current.mrrCents, currency, 0)} / ${money(breakEven, currency, 0)} MRR)`}
          max={breakEven}
          tone={gap !== null && gap <= 0n ? "success" : "accent"}
          value={Math.min(Number(current.mrrCents), breakEven)}
          valueText={
            gap !== null && gap <= 0n
              ? "Break-even reached"
              : `${((Number(current.mrrCents) / breakEven) * 100).toFixed(1)}%${
                  current.additionalAccounts !== null
                    ? ` · ${count(current.additionalAccounts)} cust left`
                    : ""
                }`
          }
        />
      ) : null}

      <Stats
        items={[
          {
            label: "Fixed costs / mo",
            value: money(fixed, currency, 0),
            note: `${values.fixedCosts.length} line${values.fixedCosts.length === 1 ? "" : "s"}`,
          },
          {
            label: "Contribution margin",
            value: pct(values.contributionRatioHundredths),
            note:
              contribution !== null
                ? `${money(contribution, currency)} per customer`
                : "After variable costs",
          },
          gap !== null
            ? {
                label: gap > 0n ? "Gap to break-even" : "Above break-even",
                value: (
                  <span className={gap > 0n ? "text-danger" : "text-success"}>
                    {gap > 0n ? "−" : "+"}
                    {money(gap > 0n ? gap : -gap, currency, 0)}
                  </span>
                ),
                note: "MRR / mo",
              }
            : { label: "Gap to break-even", value: "—", note: "Add current MRR" },
          result !== null
            ? {
                label: "Monthly result",
                value: (
                  <span className={result < 0n ? "text-danger" : "text-success"}>
                    {result < 0n ? "−" : "+"}
                    {money(result < 0n ? -result : result, currency, 0)}
                  </span>
                ),
                note: result < 0n ? "Loss after all costs" : "Profit after all costs",
              }
            : {
                label: "After break-even",
                value: contribution !== null ? `+${money(contribution, currency)}` : "—",
                note: "Profit per extra customer",
              },
        ]}
      />

      {arpa !== null && contribution !== null && variablePerCustomer !== null ? (
        <SplitBar
          format={(value) => money(value, currency)}
          label={`Where each ${money(arpa, currency)} customer goes`}
          segments={[
            {
              label: "Toward fixed costs",
              value: Math.max(0, Number(contribution)),
              tone: "data-1" as const,
            },
            {
              label: "Variable costs",
              value: Math.max(0, variablePerCustomer),
              tone: "data-4" as const,
            },
          ].filter((segment) => segment.value > 0)}
        />
      ) : null}

      <DataTable
        columns={[
          { key: "name", label: "Fixed cost", value: (row: BreakEvenMrrFixedCostLine) => row.name },
          {
            key: "entered",
            label: "Entered",
            value: (row: BreakEvenMrrFixedCostLine) =>
              `${money(row.enteredCents, currency)} / ${row.period === "year" ? "yr" : "mo"}`,
            hideBelow: "sm",
          },
          {
            key: "monthly",
            label: "Per month",
            type: "number",
            value: (row: BreakEvenMrrFixedCostLine) => Number(row.monthlyCents),
            format: (value) => money(value, currency),
          },
          {
            key: "share",
            label: "Share",
            type: "number",
            value: (row: BreakEvenMrrFixedCostLine) =>
              fixed > 0 ? Number(row.monthlyCents) / fixed : 0,
            format: (value) => `${(value * 100).toFixed(1)}%`,
          },
        ]}
        label="Fixed costs per month"
        rowKey="id"
        rows={costRows}
      />

      <div className="flex flex-wrap items-center justify-between gap-2 text-[0.8125rem]">
        <span className="text-faint">Rounded up to the next cent and the next whole customer.</span>
        <Link
          className="text-muted underline decoration-line-strong underline-offset-4 hover:text-fg"
          href="/startup-runway-calculator"
        >
          Check your runway →
        </Link>
      </div>
    </div>
  );
}
