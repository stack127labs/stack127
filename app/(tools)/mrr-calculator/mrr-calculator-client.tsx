"use client";

import Link from "next/link";
import { type FormEvent, useRef, useState } from "react";
import { ActionButton } from "@/components/ui/action-button";
import { Button } from "@/components/ui/button";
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
  calculateMrr,
  MRR_CURRENCIES,
  type MrrBillingInterval,
  type MrrCurrency,
  type MrrPlanFieldErrors,
  type MrrPlanResult,
  type MrrValues,
} from "@/lib/mrr-calculator/engine";
import { parseMoneyCents, SAAS_ECONOMICS_MAX_MONEY_CENTS } from "@/lib/saas-economics/shared";

type Row = {
  id: string;
  name: string;
  price: string;
  interval: MrrBillingInterval;
  subscriptions: string;
};

type Draft = { rows: Row[]; goal: string; currency: MrrCurrency };

type Shown = { values: MrrValues; goalCents: number | null };

type Errors = { rows: MrrPlanFieldErrors[]; plans?: string; goal?: string };

const INTERVALS: { value: MrrBillingInterval; label: string }[] = [
  { value: "monthly", label: "Monthly" },
  { value: "quarterly", label: "Quarterly" },
  { value: "semiannual", label: "6-monthly" },
  { value: "annual", label: "Annual" },
];

const SHORT: Record<MrrBillingInterval, string> = {
  monthly: "Mo",
  quarterly: "Qtr",
  semiannual: "6-mo",
  annual: "Yr",
};

const MONTHS: Record<MrrBillingInterval, number> = {
  monthly: 1,
  quarterly: 3,
  semiannual: 6,
  annual: 12,
};

const CURRENCIES = MRR_CURRENCIES.map((code) => ({ value: code, label: code }));

const blankRow = (id: string): Row => ({
  id,
  name: "",
  price: "",
  interval: "monthly",
  subscriptions: "",
});

const EMPTY: Draft = { rows: [blankRow("plan-1")], goal: "", currency: "USD" };

const PRESET: Draft = {
  rows: [
    { id: "plan-1", name: "Starter", price: "29", interval: "monthly", subscriptions: "180" },
    { id: "plan-2", name: "Pro", price: "79", interval: "monthly", subscriptions: "95" },
    { id: "plan-3", name: "Pro", price: "790", interval: "annual", subscriptions: "60" },
    { id: "plan-4", name: "Team", price: "2400", interval: "annual", subscriptions: "18" },
  ],
  goal: "25000",
  currency: "USD",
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

const percent = (value: number) => `${(Math.round(value * 1000) / 10).toFixed(1)}%`;

function compute(draft: Draft): { shown: Shown } | { errors: Errors } {
  const result = calculateMrr({
    currency: draft.currency,
    plans: draft.rows.map((row) => ({
      name: row.name,
      price: row.price,
      interval: row.interval,
      subscriptions: row.subscriptions,
    })),
  });
  let goalCents: number | null = null;
  let goalError: string | undefined;
  if (draft.goal.trim()) {
    const parsed = parseMoneyCents(draft.goal, { min: 1n, max: SAAS_ECONOMICS_MAX_MONEY_CENTS });
    if (parsed.ok) goalCents = Number(parsed.value);
    else goalError = "Enter a goal above 0, up to two decimals.";
  }
  if (result.status === "invalid" || goalError) {
    return {
      errors: {
        rows: result.status === "invalid" ? result.errors.rows : [],
        plans: result.status === "invalid" ? result.errors.plans : undefined,
        goal: goalError,
      },
    };
  }
  return { shown: { values: result.values, goalCents } };
}

export function MrrCalculatorClient() {
  const [draft, setDraft] = useState<Draft>(EMPTY);
  const [errors, setErrors] = useState<Errors>({ rows: [] });
  const [shown, setShown] = useState<Shown | null>(null);
  const [stale, setStale] = useState(false);
  const nextRow = useRef(5);

  const dirty =
    draft.goal.trim() !== "" ||
    draft.rows.length > 1 ||
    draft.rows.some((row) => row.name.trim() || row.price.trim() || row.subscriptions.trim());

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
    setErrors({ rows: [] });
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
    setErrors({ rows: [] });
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
        <RepeatableList
          addLabel="Add pricing plan"
          itemKey={(row) => row.id}
          items={draft.rows}
          label="Pricing plans"
          max={20}
          newItem={() => {
            const id = `plan-${nextRow.current}`;
            nextRow.current += 1;
            return blankRow(id);
          }}
          onChange={(rows) => update({ rows })}
          renderItem={(row, index, change) => {
            const rowErrors = errors.rows[index] ?? {};
            return (
              <div className="grid grid-cols-[minmax(0,1fr)_7.75rem] gap-2 border-b border-line pb-3">
                <TextField
                  error={rowErrors.name ? "80 characters max." : undefined}
                  hideLabel={index > 0}
                  label="Plan"
                  onChange={(event) => change({ ...row, name: event.target.value })}
                  placeholder={index === 0 ? "Starter" : "Plan name"}
                  value={row.name}
                />
                <Select
                  error={rowErrors.interval}
                  hideLabel={index > 0}
                  label="Billing"
                  onChange={(value) => {
                    const interval = INTERVALS.find((item) => item.value === value);
                    if (interval) change({ ...row, interval: interval.value });
                  }}
                  options={INTERVALS}
                  value={row.interval}
                />
                <NumberField
                  error={rowErrors.price ? "Enter a price, like 29." : undefined}
                  hideLabel={index > 0}
                  label={`Price (${draft.currency})`}
                  onChange={(event) => change({ ...row, price: event.target.value })}
                  placeholder={index === 0 ? "29" : "Price"}
                  value={row.price}
                />
                <NumberField
                  error={rowErrors.subscriptions ? "Whole number." : undefined}
                  hideLabel={index > 0}
                  inputMode="numeric"
                  label="Customers"
                  onChange={(event) => change({ ...row, subscriptions: event.target.value })}
                  placeholder={index === 0 ? "180" : "Customers"}
                  value={row.subscriptions}
                />
              </div>
            );
          }}
        />
        {errors.plans ? <p className="text-xs text-danger">{errors.plans}</p> : null}

        <div className="grid grid-cols-[minmax(0,1fr)_6.5rem] gap-2.5">
          <NumberField
            error={errors.goal}
            label={
              <span>
                MRR goal <span className="font-normal text-faint">optional</span>
              </span>
            }
            onChange={(event) => update({ goal: event.target.value })}
            placeholder="25000"
            value={draft.goal}
          />
          <Select
            label="Currency"
            onChange={(value) => {
              const code = MRR_CURRENCIES.find((item) => item === value);
              if (code) update({ currency: code });
            }}
            options={CURRENCIES}
            value={draft.currency}
          />
        </div>

        <div className="flex items-center gap-2 pt-1">
          <Button className="flex-1" type="submit" variant="primary">
            Calculate MRR
          </Button>
          {dirty || shown ? (
            <Button onClick={reset} size="md" type="button" variant="ghost">
              Reset
            </Button>
          ) : null}
        </div>
      </form>

      <section aria-label="MRR result" className="min-w-0">
        {stale ? (
          <StatusMessage className="mb-4" tone="neutral">
            Inputs changed. Click Calculate MRR to update.
          </StatusMessage>
        ) : null}

        {!shown ? (
          <div className="py-6 @3xl:py-12">
            <EmptyState
              action={
                <Button onClick={tryPreset} size="sm" variant="secondary">
                  Try 4 plans, monthly and annual
                </Button>
              }
              description="True monthly MRR with annual and quarterly plans spread out, plus ARR, ARPA, plan mix and goal progress."
              title="Add your pricing plans"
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
  const { values, goalCents } = shown;
  const currency = values.currency;
  const total = values.totalMrrRoundedCents;
  const exactTotal = values.totalMrrTwelfthCents / 12;
  const accounts = values.rows.reduce((sum, row) => sum + row.subscriptions, 0);
  const arpa = accounts > 0 ? exactTotal / accounts : 0;
  const annualShare =
    exactTotal > 0
      ? values.rows
          .filter((row) => row.interval !== "monthly")
          .reduce((sum, row) => sum + row.mrrTwelfthCents / 12, 0) / exactTotal
      : 0;
  const share = (row: MrrPlanResult) =>
    exactTotal > 0 ? row.mrrTwelfthCents / 12 / exactTotal : 0;
  const label = (row: MrrPlanResult) => `${row.name} · ${SHORT[row.interval]}`;

  const summary = [
    `MRR: ${money(total, currency)} / month`,
    `ARR: ${money(values.annualizedArrCents, currency)}`,
    `Accounts: ${accounts.toLocaleString("en-US")} · ARPA ${money(Math.round(arpa), currency, 2)}`,
    ...values.rows.map(
      (row) =>
        `${label(row)}: ${row.subscriptions.toLocaleString("en-US")} × ${money(row.priceCents, currency)} = ${money(row.mrrRoundedCents, currency)}/mo (${percent(share(row))})`,
    ),
  ].join("\n");

  return (
    <div className={cx("flex flex-col gap-6 transition-opacity", stale && "opacity-60")}>
      <PrimaryResult
        label="Monthly recurring revenue"
        lead={`${money(values.annualizedArrCents, currency)} ARR across ${accounts.toLocaleString("en-US")} paying accounts.`}
        tone="accent"
        unit="/ month"
        value={money(total, currency)}
      />

      <Stats
        items={[
          {
            label: "ARR",
            value: money(values.annualizedArrCents, currency),
            note: "MRR × 12",
          },
          {
            label: "ARPA",
            value: money(Math.round(arpa), currency, 2),
            note: "Per account / month",
          },
          {
            label: "Billed upfront",
            value: percent(annualShare),
            note: "Of MRR on longer cycles",
          },
          { label: "Accounts", value: accounts.toLocaleString("en-US"), note: "Active" },
        ]}
      />

      {goalCents !== null ? (
        <ProgressBar
          label={`Goal progress (${money(goalCents, currency)} MRR)`}
          max={goalCents}
          tone={total >= goalCents ? "success" : "accent"}
          value={Math.min(total, goalCents)}
          valueText={
            total >= goalCents
              ? `Reached · ${money(total - goalCents, currency)} over`
              : `${percent(total / goalCents)} · ${money(goalCents - total, currency)} left`
          }
        />
      ) : null}

      {exactTotal > 0 ? (
        <SplitBar
          format={(value) => money(value, currency)}
          label={`MRR share by plan (${accounts.toLocaleString("en-US")} accounts)`}
          segments={values.rows
            .filter((row) => row.mrrRoundedCents > 0)
            .map((row) => ({
              label: `${row.rowNumber}. ${label(row)}`,
              value: row.mrrRoundedCents,
            }))}
        />
      ) : (
        <StatusMessage tone="warning">
          Every plan adds up to 0. Add a price and a customer count to see MRR.
        </StatusMessage>
      )}

      <DataTable
        columns={[
          { key: "name", label: "Plan", value: (row: MrrPlanResult) => row.name },
          {
            key: "billing",
            label: "Billing",
            value: (row: MrrPlanResult) =>
              row.interval === "monthly"
                ? "Monthly"
                : `${INTERVALS.find((item) => item.value === row.interval)?.label} (${money(row.priceCents, currency)})`,
            hideBelow: "sm",
          },
          {
            key: "accounts",
            label: "Accounts",
            type: "number",
            value: (row: MrrPlanResult) => row.subscriptions,
          },
          {
            key: "monthly",
            label: "Monthly eq.",
            type: "number",
            value: (row: MrrPlanResult) => row.priceCents / MONTHS[row.interval],
            format: (value) => money(Math.round(value), currency, 2),
            hideBelow: "md",
          },
          {
            key: "mrr",
            label: "MRR",
            type: "number",
            value: (row: MrrPlanResult) => row.mrrRoundedCents,
            format: (value) => money(value, currency),
          },
          {
            key: "share",
            label: "Share",
            type: "number",
            value: (row: MrrPlanResult) => share(row),
            format: percent,
          },
        ]}
        label="MRR by plan"
        rowKey={(row) => String(row.rowNumber)}
        rows={values.rows}
      />

      <div className="flex flex-wrap items-center justify-between gap-3 text-[0.8125rem]">
        <ActionButton kind="copy" label="Copy summary" text={summary} variant="ghost" />
        <span className="flex flex-wrap gap-4">
          <Link
            className="text-muted underline decoration-line-strong underline-offset-4 hover:text-fg"
            href={`/arr-calculator?mrr=${(total / 100).toFixed(2)}&currency=${currency}`}
          >
            Project ARR →
          </Link>
          <Link
            className="text-muted underline decoration-line-strong underline-offset-4 hover:text-fg"
            href={`/mrr-waterfall-calculator?start=${(total / 100).toFixed(2)}&currency=${currency}`}
          >
            Build an MRR bridge →
          </Link>
        </span>
      </div>

      {values.roundingDifference ? (
        <p className="text-xs text-faint">
          Plan rows are rounded to the cent, so they can differ from the total by a cent.
        </p>
      ) : null}
    </div>
  );
}
