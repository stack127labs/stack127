"use client";

import type { EChartsOption } from "echarts";
import Link from "next/link";
import { type FormEvent, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Chart, type ChartSeries } from "@/components/ui/chart";
import { ChoiceGroup } from "@/components/ui/choices";
import { DataTable } from "@/components/ui/data-table";
import { EmptyState } from "@/components/ui/empty-state";
import { NumberField } from "@/components/ui/number-field";
import { PrimaryResult, Stats } from "@/components/ui/results";
import { StatusMessage } from "@/components/ui/status-message";
import { cx } from "@/components/ui/styles";
import {
  calculateMrrGoal,
  type MrrGoalCustomerTimeline,
  type MrrGoalErrors,
  type MrrGoalSolveFor,
  type MrrGoalValues,
} from "@/lib/mrr-goal-calculator/engine";
import { SAAS_ECONOMICS_CURRENCIES, type SaasEconomicsCurrency } from "@/lib/saas-economics/shared";

type Draft = {
  solveFor: MrrGoalSolveFor;
  currency: SaasEconomicsCurrency;
  goalAmount: string;
  monthlyArpa: string;
  currentCustomers: string;
  newCustomersPerMonth: string;
  churnPercent: string;
  deadlineMonths: string;
};

type Shown = { values: MrrGoalValues; timeline: MrrGoalCustomerTimeline; from: Date };

const UNITS = SAAS_ECONOMICS_CURRENCIES.map((code) => ({ value: code, label: code }));

const EMPTY: Draft = {
  solveFor: "date",
  currency: "USD",
  goalAmount: "",
  monthlyArpa: "",
  currentCustomers: "",
  newCustomersPerMonth: "",
  churnPercent: "",
  deadlineMonths: "",
};

const PRESET: Draft = {
  ...EMPTY,
  goalAmount: "25000",
  monthlyArpa: "49",
  currentCustomers: "163",
  newCustomersPerMonth: "32",
  churnPercent: "4",
};

function isCurrency(value: unknown): value is SaasEconomicsCurrency {
  return (
    typeof value === "string" && (SAAS_ECONOMICS_CURRENCIES as readonly string[]).includes(value)
  );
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
    maximumFractionDigits: 1,
  }).format(cents / 100);
}

const count = (value: bigint | number) => Number(value).toLocaleString("en-US");

function monthLabel(from: Date, months: number) {
  return new Date(from.getFullYear(), from.getMonth() + months, 1).toLocaleDateString("en-US", {
    month: "short",
    year: "numeric",
  });
}

function duration(months: number) {
  if (months < 12) return `${months} month${months === 1 ? "" : "s"}`;
  const years = Math.floor(months / 12);
  const rest = months % 12;
  return `${years} yr${years === 1 ? "" : "s"}${rest ? ` ${rest} mo` : ""}`;
}

/** Steady-state customers when new customers equal churned ones: pace ÷ churn. */
function ceilingCustomers(timeline: MrrGoalCustomerTimeline) {
  return timeline.ceiling ? Number(timeline.ceiling.floor) : null;
}

export function MrrGoalCalculatorClient() {
  const [draft, setDraft] = useState<Draft>(EMPTY);
  const [errors, setErrors] = useState<MrrGoalErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [shown, setShown] = useState<Shown | null>(null);
  const [stale, setStale] = useState(false);

  const dirty = (Object.keys(EMPTY) as (keyof Draft)[]).some(
    (key) => key !== "currency" && key !== "solveFor" && draft[key].trim() !== "",
  );

  function update(patch: Partial<Draft>) {
    setDraft((current) => ({ ...current, ...patch }));
    if (shown) setStale(true);
  }

  function run(next: Draft) {
    const pace = next.solveFor === "pace";
    // The timeline only runs when one of its fields is filled, so ask for them up front.
    const missing: MrrGoalErrors = {};
    if (!next.currentCustomers.trim()) {
      missing.currentCustomers = { code: "missing", message: "Enter customers now. 0 is fine." };
    }
    if (!next.churnPercent.trim()) {
      missing.churnPercent = { code: "missing", message: "Enter monthly churn. 0 if none." };
    }
    const result = calculateMrrGoal({
      currency: next.currency,
      goalAmount: next.goalAmount,
      goalPeriod: "month",
      monthlyArpa: next.monthlyArpa,
      method: "customers",
      solveFor: next.solveFor,
      currentCustomers: next.currentCustomers,
      newCustomersPerMonth: pace ? "" : next.newCustomersPerMonth,
      churnPercent: next.churnPercent,
      currentMrr: "",
      growthPercent: "",
      deadlineMonths: pace ? next.deadlineMonths : "",
      visitorToSignupPercent: "",
      signupToPaidPercent: "",
    });
    if (result.status === "invalid" || Object.keys(missing).length > 0) {
      setErrors({ ...missing, ...(result.status === "invalid" ? result.errors : {}) });
      setFormError(result.status === "invalid" ? (result.errors.form?.message ?? null) : null);
      return;
    }
    const timeline = result.values.timeline;
    if (timeline?.method !== "customers") {
      setFormError("Fill in customers and churn to see a timeline.");
      return;
    }
    setErrors({});
    setFormError(null);
    setShown({ values: result.values, timeline, from: new Date() });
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
    setFormError(null);
    setShown(null);
    setStale(false);
  }

  const message = (key: keyof Draft) => errors[key]?.message;

  return (
    <div className="grid gap-10 border-t border-line pt-7 @3xl:grid-cols-[18.5rem_minmax(0,1fr)] @3xl:gap-10">
      <form
        className="flex min-w-0 flex-col gap-3.5 @3xl:border-r @3xl:border-line @3xl:pr-8"
        noValidate
        onSubmit={submit}
      >
        <ChoiceGroup
          choices={[
            { value: "date", label: "Solve goal date" },
            { value: "pace", label: "Solve pace" },
          ]}
          hideLabel
          label="Solve for"
          look="segmented"
          onChange={(value) => {
            if (value === "date" || value === "pace") update({ solveFor: value });
          }}
          value={draft.solveFor}
        />

        <NumberField
          error={message("goalAmount") ?? message("currency")}
          label="Target MRR"
          onChange={(event) => update({ goalAmount: event.target.value })}
          onUnitChange={(unit) => {
            if (isCurrency(unit)) update({ currency: unit });
          }}
          placeholder="25000"
          unitValue={draft.currency}
          units={UNITS}
          value={draft.goalAmount}
        />

        <div className="grid grid-cols-2 gap-2.5">
          <NumberField
            error={message("monthlyArpa")}
            label="ARPA"
            onChange={(event) => update({ monthlyArpa: event.target.value })}
            placeholder="49"
            unit="/ mo"
            value={draft.monthlyArpa}
          />
          <NumberField
            error={message("currentCustomers")}
            inputMode="numeric"
            label="Customers now"
            onChange={(event) => update({ currentCustomers: event.target.value })}
            placeholder="163"
            value={draft.currentCustomers}
          />
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          {draft.solveFor === "date" ? (
            <NumberField
              error={message("newCustomersPerMonth")}
              inputMode="numeric"
              label="New / mo"
              onChange={(event) => update({ newCustomersPerMonth: event.target.value })}
              placeholder="32"
              unit="cust"
              value={draft.newCustomersPerMonth}
            />
          ) : (
            <NumberField
              error={message("deadlineMonths")}
              inputMode="numeric"
              label="Reach it in"
              onChange={(event) => update({ deadlineMonths: event.target.value })}
              placeholder="12"
              unit="mo"
              value={draft.deadlineMonths}
            />
          )}
          <NumberField
            error={message("churnPercent")}
            label="Churn / mo"
            onChange={(event) => update({ churnPercent: event.target.value })}
            placeholder="4"
            unit="%"
            value={draft.churnPercent}
          />
        </div>

        {formError ? <p className="text-xs text-danger">{formError}</p> : null}

        <div className="flex items-center gap-2 pt-1">
          <Button className="flex-1" type="submit" variant="primary">
            {draft.solveFor === "date" ? "Find goal date" : "Find required pace"}
          </Button>
          {dirty || shown ? (
            <Button onClick={reset} size="md" type="button" variant="ghost">
              Reset
            </Button>
          ) : null}
        </div>
      </form>

      <section aria-label="MRR goal result" className="min-w-0">
        {stale ? (
          <StatusMessage className="mb-4" tone="neutral">
            Inputs changed. Click{" "}
            {draft.solveFor === "date" ? "Find goal date" : "Find required pace"} to update.
          </StatusMessage>
        ) : null}

        {!shown ? (
          <div className="py-6 @3xl:py-12">
            <EmptyState
              action={
                <Button onClick={tryPreset} size="sm" variant="secondary">
                  Try $25K goal, 32 new/mo, 4% churn
                </Button>
              }
              description="The month you hit your MRR goal, or the pace you need, plus the churn ceiling that quietly caps your growth."
              title="Set your MRR goal"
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
  const { values, timeline, from } = shown;
  const currency = values.currency;
  const arpa = Number(values.monthlyArpaCents);
  const goalCents = Number(values.goal.monthlyGoalCents);
  const required = Number(values.goal.customersNeeded);
  const pace = Number(timeline.pace);
  const ceiling = ceilingCustomers(timeline);
  const ceilingCents = ceiling !== null ? ceiling * arpa : null;
  const outcome = timeline.outcome;
  const nowCents = Number(timeline.currentCustomers) * arpa;

  const format = useMemo(() => (value: number) => compact(value * 100, currency), [currency]);

  const chart = useMemo(() => {
    const labels = timeline.path.map((point) => (point.month === 0 ? "Now" : `Mo ${point.month}`));
    const series: ChartSeries[] = [
      { name: "MRR", values: timeline.path.map((point) => Number(point.mrrCents) / 100) },
      { name: "Goal", values: timeline.path.map(() => goalCents / 100) },
    ];
    // Show the ceiling when it is close enough to matter on the same scale.
    if (ceilingCents !== null && ceilingCents <= goalCents * 2.5) {
      series.push({ name: "Churn ceiling", values: timeline.path.map(() => ceilingCents / 100) });
    }
    // Plain lines: an area chart would stack the goal and ceiling on top of MRR.
    const option: EChartsOption = {
      series: series.map((item, index) => ({
        name: item.name,
        type: "line",
        data: item.values,
        smooth: index === 0 ? 0.25 : undefined,
        showSymbol: false,
        areaStyle: index === 0 ? { opacity: 0.16 } : undefined,
        lineStyle: index === 0 ? undefined : { type: "dashed", width: 1.5 },
      })),
    };
    return { labels, series, option };
  }, [timeline, goalCents, ceilingCents]);

  const milestones = [0.25, 0.5, 0.75, 1].map((share) => {
    const target = Math.round(goalCents * share);
    const point = timeline.path.find((item) => Number(item.mrrCents) >= target);
    return {
      id: `m${share}`,
      label: share === 1 ? "Goal" : `${share * 100}%`,
      target,
      customers: Math.ceil(target / arpa),
      month: point ? point.month : null,
    };
  });

  let primary: {
    label: string;
    value: string;
    lead: string;
    tone: "accent" | "danger" | "success";
  };
  if (outcome.kind === "reached") {
    primary = {
      label: `Projected goal date (${money(goalCents, currency)} MRR)`,
      value: monthLabel(from, outcome.month),
      lead: `${duration(outcome.month)} from now, with ${count(required)} customers at ${money(arpa, currency)}.`,
      tone: "accent",
    };
  } else if (outcome.kind === "alreadyThere") {
    primary = {
      label: `Goal (${money(goalCents, currency)} MRR)`,
      value: "Already there",
      lead:
        outcome.fallsBelowInMonth !== null
          ? `But at this pace churn pulls you back under the goal in ${monthLabel(from, outcome.fallsBelowInMonth)}.`
          : `${count(timeline.currentCustomers)} customers already cover it.`,
      tone: outcome.fallsBelowInMonth !== null ? "danger" : "success",
    };
  } else if (outcome.kind === "paceForDeadline") {
    primary = {
      label: `New customers needed per month (by ${monthLabel(from, outcome.deadlineMonths)})`,
      value: outcome.alreadyThere && pace === 0 ? "0" : count(pace),
      lead: `${money(pace * arpa, currency)} new MRR a month to reach ${money(goalCents, currency)} in ${duration(outcome.deadlineMonths)}.`,
      tone: "accent",
    };
  } else if (outcome.kind === "beyondHorizon") {
    primary = {
      label: `Projected goal date (${money(goalCents, currency)} MRR)`,
      value: "50+ years",
      lead: "At this pace the goal is technically reachable, but not within 50 years.",
      tone: "danger",
    };
  } else {
    primary = {
      label: `Projected goal date (${money(goalCents, currency)} MRR)`,
      value: "Never at this pace",
      lead:
        outcome.reason === "ceiling"
          ? `You need at least ${count(outcome.paceToReach)} new customers a month to get there.`
          : "With no new customers, MRR can't grow.",
      tone: "danger",
    };
  }

  const ceilingBelowGoal =
    (outcome.kind === "unreachable" && outcome.reason === "ceiling") ||
    (ceiling !== null && ceiling < required);

  return (
    <div className={cx("flex flex-col gap-6 transition-opacity", stale && "opacity-60")}>
      <PrimaryResult
        label={primary.label}
        lead={primary.lead}
        tone={primary.tone}
        value={primary.value}
      />

      {ceiling !== null ? (
        <StatusMessage tone={ceilingBelowGoal ? "danger" : "success"}>
          {ceilingBelowGoal
            ? `Churn ceiling: at ${count(pace)} new a month and ${Number(timeline.churnHundredths) / 100}% churn, you level off at about ${count(ceiling)} customers (${money(ceilingCents ?? 0, currency, 0)} MRR). That's below your goal.`
            : `Churn ceiling ${money(ceilingCents ?? 0, currency, 0)} MRR (${count(ceiling)} customers) sits above your goal, so the goal is reachable at this pace.`}
        </StatusMessage>
      ) : (
        <StatusMessage tone="neutral">
          With 0% churn there is no ceiling. MRR grows by {money(pace * arpa, currency)} every
          month.
        </StatusMessage>
      )}

      <Stats
        items={[
          {
            label: "New MRR / mo",
            value: money(pace * arpa, currency, 0),
            note: `${count(pace)} × ${money(arpa, currency)}`,
          },
          {
            label: `Churn at goal`,
            value: `−${money(Number(timeline.lostPerMonthAtGoal) * arpa, currency, 0)}`,
            note: `${count(timeline.lostPerMonthAtGoal)} customers / mo`,
          },
          {
            label: "Churn ceiling",
            value: ceilingCents !== null ? money(ceilingCents, currency, 0) : "None",
            note: ceiling !== null ? `${count(ceiling)} customers max` : "0% churn",
          },
          {
            label: "Customers at goal",
            value: count(required),
            note: `${count(timeline.remainingCustomers)} more than now`,
          },
        ]}
      />

      <div className="flex flex-col gap-2">
        <span className="text-sm text-muted">
          MRR trajectory ({compact(nowCents, currency)} now → {compact(goalCents, currency)} goal)
        </span>
        <Chart
          format={format}
          height={240}
          label={`Projected MRR by month against a ${money(goalCents, currency)} goal`}
          labels={chart.labels}
          option={chart.option}
          series={chart.series}
          type="line"
        />
      </div>

      <DataTable
        columns={[
          { key: "label", label: "Milestone" },
          {
            key: "target",
            label: "MRR",
            type: "number",
            format: (value) => money(value, currency, 0),
          },
          {
            key: "customers",
            label: "Customers",
            type: "number",
            hideBelow: "sm",
          },
          {
            key: "month",
            label: "When",
            value: (row: (typeof milestones)[number]) => row.month,
            render: (row: (typeof milestones)[number]) =>
              row.month === null ? (
                <span className="text-faint">Not on this path</span>
              ) : row.month === 0 ? (
                "Now"
              ) : (
                `Mo ${row.month} · ${monthLabel(from, row.month)}`
              ),
          },
        ]}
        label="MRR milestones on the way to the goal"
        rowKey="id"
        rows={milestones}
      />

      <div className="flex flex-wrap items-center justify-between gap-2 text-[0.8125rem]">
        <span className="text-faint">
          Churn applies to the customer base each month. Expansion revenue is not modelled.
        </span>
        <Link
          className="text-muted underline decoration-line-strong underline-offset-4 hover:text-fg"
          href="/churn-rate-converter"
        >
          Convert churn rates →
        </Link>
      </div>
    </div>
  );
}
