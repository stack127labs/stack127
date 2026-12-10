"use client";

import Link from "next/link";
import { type FormEvent, type KeyboardEvent, useEffect, useId, useRef, useState } from "react";
import { ArrowRight } from "@/components/icons";
import { ActionButton } from "@/components/ui/action-button";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { NumberField } from "@/components/ui/number-field";
import { StatusMessage } from "@/components/ui/status-message";
import { cx } from "@/components/ui/styles";
import {
  AD_REVENUE_TABS,
  type AdRevenueErrors,
  type AdRevenueField,
  type AdRevenueInput,
  type AdRevenueTab,
  type AdRevenueValues,
  adRevenueShareParams,
  calculateAdRevenue,
  EMPTY_AD_REVENUE_INPUT,
  formatCompactCount,
  formatCompactMoney,
  formatInteger,
  formatMoney,
  formulaLine,
  isTrafficUnit,
  parseAdRevenueQuery,
  rpmLabel,
  TAB_FIELDS,
  type TrafficUnit,
  unitWord,
} from "@/lib/ad-networks/revenue/engine";

type Shown = { input: AdRevenueInput; values: AdRevenueValues };

const TAB_META: { id: AdRevenueTab; label: string; button: string }[] = [
  { id: "revenue", label: "Revenue", button: "Calculate" },
  { id: "cpm", label: "CPM → RPM", button: "Calculate RPM" },
  { id: "rpm", label: "Find RPM", button: "Find RPM" },
];

const TRAFFIC_UNIT_OPTIONS = [
  { value: "pageviews", label: "Pageviews" },
  { value: "sessions", label: "Sessions" },
];

const IMPRESSION_UNIT_OPTIONS = [
  { value: "pageviews", label: "per pageview" },
  { value: "sessions", label: "per session" },
];

type Preset = { label: string; patch: Partial<AdRevenueInput> };

const EMPTY_PRESETS: Record<AdRevenueTab, { title: string; copy: string; presets: Preset[] }> = {
  revenue: {
    title: "Enter your traffic and RPM to estimate earnings",
    copy: "Switch tabs on the left to convert CPM to RPM or calculate your current RPM from monthly revenue.",
    presets: [
      {
        label: "Try: 50K pv · $12 RPM · $2K goal",
        patch: {
          tab: "revenue",
          unit: "pageviews",
          traffic: "50,000",
          rpm: "12.00",
          goal: "2,000",
        },
      },
      {
        label: "Try: 200K pv · $18 RPM",
        patch: { tab: "revenue", unit: "pageviews", traffic: "200,000", rpm: "18.00", goal: "" },
      },
    ],
  },
  cpm: {
    title: "Enter your CPM and ad slots to find RPM",
    copy: "Add monthly traffic too if you want monthly revenue and total ad impressions.",
    presets: [
      {
        label: "Try: $3 CPM · 4 ads · 50K pv",
        patch: {
          tab: "cpm",
          unit: "pageviews",
          cpm: "3.00",
          impressions: "4",
          traffic: "50,000",
          goal: "",
        },
      },
      {
        label: "Try: $4.50 CPM · 5 ads",
        patch: {
          tab: "cpm",
          unit: "pageviews",
          cpm: "4.50",
          impressions: "5",
          traffic: "",
          goal: "",
        },
      },
    ],
  },
  rpm: {
    title: "Enter your ad revenue and traffic to find RPM",
    copy: "See your real Page or Session RPM and what your site would earn as traffic grows.",
    presets: [
      {
        label: "Try: $600/mo · 50K pv",
        patch: { tab: "rpm", unit: "pageviews", revenue: "600.00", traffic: "50,000", goal: "" },
      },
      {
        label: "Try: $2,400/mo · 120K sess",
        patch: {
          tab: "rpm",
          unit: "sessions",
          revenue: "2,400",
          traffic: "120,000",
          goal: "5,000",
        },
      },
    ],
  },
};

function firstErrorField(errors: AdRevenueErrors, tab: AdRevenueTab): AdRevenueField | null {
  return TAB_FIELDS[tab].find((field) => field in errors) ?? null;
}

function summarySentence(values: AdRevenueValues): string {
  if (values.tab === "revenue") {
    return `Estimated monthly revenue ${formatMoney(values.monthly)}, yearly ${formatMoney(values.yearly)}.`;
  }
  const base = `${rpmLabel(values.unit)} ${formatMoney(values.rpm)}.`;
  return values.monthly ? `${base} Monthly revenue ${formatMoney(values.monthly)}.` : base;
}

export function AdRevenueCalculator() {
  const [input, setInput] = useState<AdRevenueInput>(EMPTY_AD_REVENUE_INPUT);
  const [shown, setShown] = useState<Shown | null>(null);
  const [errors, setErrors] = useState<AdRevenueErrors>({});
  const [stale, setStale] = useState(false);
  const [announcement, setAnnouncement] = useState("");
  const [shareUrl, setShareUrl] = useState<string | undefined>(undefined);

  const formRef = useRef<HTMLFormElement>(null);
  const tabBaseId = useId();

  // Shared links (?tab=revenue&unit=pageviews&traffic=50000&rpm=12.00) run immediately on load.
  useEffect(() => {
    const parsed = parseAdRevenueQuery(new URL(window.location.href).searchParams);
    if (!parsed.shared) return;
    setInput(parsed.input);
    const result = calculateAdRevenue(parsed.input);
    if (result.status === "valid") {
      setShown({ input: parsed.input, values: result.values });
      setErrors({});
      setStale(false);
      setAnnouncement(summarySentence(result.values));
    } else {
      setErrors(result.errors);
    }
  }, []);

  // Build absolute share URL from the currently displayed result.
  useEffect(() => {
    if (!shown) {
      setShareUrl(undefined);
      return;
    }
    const url = new URL(window.location.pathname, window.location.origin);
    url.search = adRevenueShareParams(shown.input).toString();
    setShareUrl(url.toString());
  }, [shown]);

  const tab = input.tab;
  const unit = input.unit;
  const activeTabMeta = TAB_META.find((item) => item.id === tab) ?? TAB_META[0];
  const dirty = TAB_FIELDS[tab].some((field) => input[field].trim() !== "");

  function focusField(field: AdRevenueField) {
    requestAnimationFrame(() => {
      const node = formRef.current?.querySelector<HTMLElement>(
        `[data-field="${field}"] input, [data-field="${field}"] select`,
      );
      node?.focus();
    });
  }

  function updateField(field: AdRevenueField, value: string) {
    setInput((prev) => ({ ...prev, [field]: value }));
    if (shown) setStale(true);
    setErrors((prev) => {
      if (!(field in prev)) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  }

  function updateUnit(nextUnit: string) {
    if (!isTrafficUnit(nextUnit) || nextUnit === unit) return;
    setInput((prev) => ({ ...prev, unit: nextUnit }));
    if (shown) setStale(true);
    setErrors((prev) => {
      const next = { ...prev };
      delete next.traffic;
      delete next.rpm;
      delete next.impressions;
      return next;
    });
  }

  function selectTab(nextTab: AdRevenueTab) {
    if (nextTab === tab) return;
    const next: AdRevenueInput = { ...input, tab: nextTab };
    setInput(next);
    setErrors({});
    // If the visitor already has valid numbers for the new tab, update the answer right away;
    // otherwise show that tab's clean empty state instead of stale output from another mode.
    const outcome = calculateAdRevenue(next);
    if (outcome.status === "valid") {
      setShown({ input: next, values: outcome.values });
      setStale(false);
      setAnnouncement(summarySentence(outcome.values));
    } else {
      setShown(null);
      setStale(false);
    }
  }

  function onTabKeyDown(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    let nextIndex: number | null = null;
    if (event.key === "ArrowRight") nextIndex = (index + 1) % AD_REVENUE_TABS.length;
    else if (event.key === "ArrowLeft")
      nextIndex = (index - 1 + AD_REVENUE_TABS.length) % AD_REVENUE_TABS.length;
    else if (event.key === "Home") nextIndex = 0;
    else if (event.key === "End") nextIndex = AD_REVENUE_TABS.length - 1;
    if (nextIndex === null) return;
    event.preventDefault();
    const nextTab = AD_REVENUE_TABS[nextIndex];
    selectTab(nextTab);
    document.getElementById(`${tabBaseId}-tab-${nextTab}`)?.focus();
  }

  function applyPreset(patch: Partial<AdRevenueInput>) {
    const next: AdRevenueInput = { ...input, ...patch };
    setInput(next);
    const outcome = calculateAdRevenue(next);
    if (outcome.status === "valid") {
      setShown({ input: next, values: outcome.values });
      setErrors({});
      setStale(false);
      setAnnouncement(summarySentence(outcome.values));
    }
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    const outcome = calculateAdRevenue(input);
    if (outcome.status === "valid") {
      setShown({ input: { ...input }, values: outcome.values });
      setErrors({});
      setStale(false);
      setAnnouncement(summarySentence(outcome.values));
    } else {
      setErrors(outcome.errors);
      const bad = firstErrorField(outcome.errors, tab);
      if (bad) focusField(bad);
    }
  }

  function reset() {
    setInput({ ...EMPTY_AD_REVENUE_INPUT, tab, unit });
    setShown(null);
    setErrors({});
    setStale(false);
    setAnnouncement("");
  }

  const values = shown?.values ?? null;
  const emptyInfo = EMPTY_PRESETS[tab];

  return (
    <div className="grid items-start gap-8 lg:grid-cols-[268px_minmax(0,1fr)] lg:gap-10">
      <form
        aria-label="Ad revenue inputs"
        className="flex flex-col gap-4 lg:border-r lg:border-line lg:pr-8"
        noValidate
        onSubmit={submit}
        ref={formRef}
      >
        <div
          aria-label="Calculation mode"
          className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] gap-0.5 rounded-md border border-line-strong bg-surface p-0.5"
          role="tablist"
        >
          {TAB_META.map((item, index) => {
            const active = item.id === tab;
            return (
              <button
                aria-controls={`${tabBaseId}-panel`}
                aria-selected={active}
                className={cx(
                  "cursor-pointer rounded-sm px-2 py-1.5 text-center text-xs font-medium whitespace-nowrap transition-colors",
                  "focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-accent-text",
                  active ? "bg-surface-2 font-semibold text-fg" : "text-muted hover:text-fg",
                )}
                id={`${tabBaseId}-tab-${item.id}`}
                key={item.id}
                onClick={() => selectTab(item.id)}
                onKeyDown={(event) => onTabKeyDown(event, index)}
                role="tab"
                tabIndex={active ? 0 : -1}
                type="button"
              >
                {item.label}
              </button>
            );
          })}
        </div>

        <div
          aria-labelledby={`${tabBaseId}-tab-${tab}`}
          className="flex flex-col gap-4"
          id={`${tabBaseId}-panel`}
          role="tabpanel"
        >
          {tab === "revenue" ? (
            <>
              <div data-field="traffic">
                <NumberField
                  error={errors.traffic}
                  inputMode="numeric"
                  label="Monthly traffic"
                  onChange={(event) => updateField("traffic", event.target.value)}
                  onUnitChange={updateUnit}
                  placeholder="e.g. 50,000"
                  unitValue={unit}
                  units={TRAFFIC_UNIT_OPTIONS}
                  value={input.traffic}
                />
              </div>

              <div data-field="rpm">
                <NumberField
                  error={errors.rpm}
                  label={rpmLabel(unit)}
                  onChange={(event) => updateField("rpm", event.target.value)}
                  placeholder="e.g. 12.00"
                  unit="USD"
                  value={input.rpm}
                />
              </div>
            </>
          ) : null}

          {tab === "cpm" ? (
            <>
              <div data-field="cpm">
                <NumberField
                  error={errors.cpm}
                  label="CPM"
                  onChange={(event) => updateField("cpm", event.target.value)}
                  placeholder="e.g. 3.00"
                  unit="USD"
                  value={input.cpm}
                />
              </div>

              <div data-field="impressions">
                <NumberField
                  error={errors.impressions}
                  label="Ad impressions"
                  onChange={(event) => updateField("impressions", event.target.value)}
                  onUnitChange={updateUnit}
                  placeholder="e.g. 4"
                  unitValue={unit}
                  units={IMPRESSION_UNIT_OPTIONS}
                  value={input.impressions}
                />
              </div>

              <div data-field="traffic">
                <NumberField
                  error={errors.traffic}
                  inputMode="numeric"
                  label={
                    <span>
                      Monthly traffic <span className="font-normal text-faint">optional</span>
                    </span>
                  }
                  onChange={(event) => updateField("traffic", event.target.value)}
                  placeholder="e.g. 50,000"
                  unit={unit === "sessions" ? "sess" : "pv"}
                  value={input.traffic}
                />
              </div>
            </>
          ) : null}

          {tab === "rpm" ? (
            <>
              <div data-field="revenue">
                <NumberField
                  error={errors.revenue}
                  label="Monthly ad revenue"
                  onChange={(event) => updateField("revenue", event.target.value)}
                  placeholder="e.g. 600.00"
                  unit="USD"
                  value={input.revenue}
                />
              </div>

              <div data-field="traffic">
                <NumberField
                  error={errors.traffic}
                  inputMode="numeric"
                  label="Monthly traffic"
                  onChange={(event) => updateField("traffic", event.target.value)}
                  onUnitChange={updateUnit}
                  placeholder="e.g. 50,000"
                  unitValue={unit}
                  units={TRAFFIC_UNIT_OPTIONS}
                  value={input.traffic}
                />
              </div>
            </>
          ) : null}

          <div data-field="goal">
            <NumberField
              error={errors.goal}
              label={
                <span>
                  Monthly goal <span className="font-normal text-faint">optional</span>
                </span>
              }
              onChange={(event) => updateField("goal", event.target.value)}
              placeholder="e.g. 2,000"
              unit="USD"
              value={input.goal}
            />
          </div>
        </div>

        <div className="flex items-center gap-2 pt-1">
          <Button className="flex-1" type="submit" variant="primary">
            {activeTabMeta.button}
          </Button>
          {dirty || shown ? (
            <Button onClick={reset} size="md" type="button" variant="ghost">
              Reset
            </Button>
          ) : null}
        </div>
      </form>

      <section aria-label="Ad revenue estimate" className="@container min-w-0">
        <StatusMessage className={stale ? "mb-4" : "sr-only"}>
          {stale ? `Inputs changed. Click ${activeTabMeta.button} to update.` : announcement}
        </StatusMessage>

        {!values ? (
          <div className="py-6 @3xl:py-10">
            <EmptyState
              action={
                <div className="flex flex-wrap justify-center gap-2">
                  {emptyInfo.presets.map((preset) => (
                    <button
                      className="cursor-pointer rounded-md border border-line-strong bg-surface px-3 py-1.5 font-mono text-xs text-muted transition-colors hover:border-[color-mix(in_srgb,var(--text)_35%,transparent)] hover:text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-text"
                      key={preset.label}
                      onClick={() => applyPreset(preset.patch)}
                      type="button"
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
              }
              description={emptyInfo.copy}
              title={emptyInfo.title}
            />
          </div>
        ) : (
          <div className={cx("flex flex-col gap-5 transition-opacity", stale && "opacity-55")}>
            <ResultsHeader shareUrl={shareUrl} values={values} />

            {values.bars.length > 0 ? <ProjectionChart values={values} /> : null}

            {values.tab === "cpm" && values.impressions ? (
              <p className="font-mono text-xs text-muted">
                Ad impressions:{" "}
                <strong className="font-semibold text-fg">
                  {formatInteger(values.impressions.monthly)}
                </strong>
                /mo ·{" "}
                <strong className="font-semibold text-fg">
                  {formatInteger(values.impressions.yearly)}
                </strong>
                /yr
              </p>
            ) : null}

            {values.goal ? <GoalCallout values={values} /> : null}

            {values.requirementsHref && values.traffic !== null ? (
              <RequirementsBridge
                href={values.requirementsHref}
                monthly={values.monthly}
                traffic={values.traffic}
                unit={values.unit}
              />
            ) : null}
          </div>
        )}
      </section>
    </div>
  );
}

/* ---------------- result sub-components ---------------- */

function ResultsHeader({
  values,
  shareUrl,
}: {
  values: AdRevenueValues;
  shareUrl: string | undefined;
}) {
  const formula = formulaLine(values);

  return (
    <div className="flex flex-wrap items-start justify-between gap-4">
      <div className="min-w-0">
        <div className="flex flex-wrap items-baseline gap-x-7 gap-y-3">
          {values.tab === "revenue" ? (
            <>
              <div>
                <p className="text-xs text-muted">Monthly revenue</p>
                <p className="tabular font-mono text-2xl font-bold tracking-tight text-accent-text @lg:text-3xl">
                  {formatMoney(values.monthly)}
                </p>
              </div>
              <div>
                <p className="text-xs text-muted">Yearly</p>
                <p className="tabular font-mono text-lg font-semibold tracking-tight text-fg @lg:text-xl">
                  {formatMoney(values.yearly, true)}
                </p>
              </div>
              <div>
                <p className="text-xs text-muted">Daily avg</p>
                <p className="tabular font-mono text-lg font-semibold tracking-tight text-fg @lg:text-xl">
                  {formatMoney(values.daily)}
                </p>
              </div>
            </>
          ) : values.tab === "cpm" ? (
            <>
              <div>
                <p className="text-xs text-muted">{rpmLabel(values.unit)}</p>
                <p className="tabular font-mono text-2xl font-bold tracking-tight text-accent-text @lg:text-3xl">
                  {formatMoney(values.rpm)}
                </p>
              </div>
              {values.monthly ? (
                <>
                  <div>
                    <p className="text-xs text-muted">Monthly</p>
                    <p className="tabular font-mono text-lg font-semibold tracking-tight text-fg @lg:text-xl">
                      {formatMoney(values.monthly)}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-muted">Yearly</p>
                    <p className="tabular font-mono text-lg font-semibold tracking-tight text-fg @lg:text-xl">
                      {formatMoney(values.yearly, true)}
                    </p>
                  </div>
                </>
              ) : null}
            </>
          ) : (
            <>
              <div>
                <p className="text-xs text-muted">Your {rpmLabel(values.unit)}</p>
                <p className="tabular font-mono text-2xl font-bold tracking-tight text-accent-text @lg:text-3xl">
                  {formatMoney(values.rpm)}
                </p>
              </div>
              <div>
                <p className="text-xs text-muted">Yearly run rate</p>
                <p className="tabular font-mono text-lg font-semibold tracking-tight text-fg @lg:text-xl">
                  {formatMoney(values.yearly, true)}
                </p>
              </div>
              <div>
                <p className="text-xs text-muted">Daily avg</p>
                <p className="tabular font-mono text-lg font-semibold tracking-tight text-fg @lg:text-xl">
                  {formatMoney(values.daily)}
                </p>
              </div>
            </>
          )}
        </div>
        {formula ? <p className="mt-2 font-mono text-xs text-faint">{formula}</p> : null}
      </div>

      <ActionButton kind="share" url={shareUrl} variant="ghost" />
    </div>
  );
}

function ProjectionChart({ values }: { values: AdRevenueValues }) {
  const isSlots = values.barMode === "slots";
  const heading = isSlots
    ? `${rpmLabel(values.unit)} at ${formatMoney(values.cpmCents !== null ? { cents: values.cpmCents, underCent: false } : null)} CPM`
    : values.tab === "rpm"
      ? `If you keep your ${formatMoney(values.rpm)} ${rpmLabel(values.unit)} as traffic grows`
      : `Monthly revenue at ${formatMoney(values.rpm)} ${rpmLabel(values.unit)}`;
  const rightLabel = isSlots
    ? `by ads per ${unitWord(values.unit, false)}`
    : values.tab === "rpm"
      ? "monthly"
      : "by traffic";

  return (
    <div className="border-y border-line py-4">
      <div className="mb-4 flex items-baseline justify-between gap-2 text-[0.6875rem] font-medium tracking-wider text-faint uppercase">
        <span>{heading}</span>
        <span className="shrink-0 font-mono">{rightLabel}</span>
      </div>

      <ol aria-label={heading} className="grid grid-cols-5 items-end gap-2 font-mono @sm:gap-3.5">
        {values.bars.map((bar) => {
          const topText = isSlots ? formatMoney(bar.primary) : formatCompactMoney(bar.primary);
          const subText = bar.secondary ? `${formatCompactMoney(bar.secondary)}/mo` : null;
          const axisText = isSlots ? bar.label : bar.current ? `${bar.label} · now` : bar.label;

          return (
            <li className="flex flex-col items-center gap-1.5" key={bar.fullLabel}>
              <span className="sr-only">
                {bar.fullLabel}: {formatMoney(bar.primary)}
                {bar.secondary ? ` (${formatMoney(bar.secondary)} a month)` : ""}
                {bar.current ? " (your current input)" : ""}
              </span>
              <span
                aria-hidden
                className={cx(
                  "tabular text-xs",
                  bar.current ? "font-semibold text-accent-text" : "text-muted",
                )}
              >
                {topText}
              </span>
              {subText ? (
                <span aria-hidden className="-mt-1 tabular text-[0.6875rem] text-faint">
                  {subText}
                </span>
              ) : null}
              <div aria-hidden className="flex h-24 w-full items-end justify-center">
                <div
                  className={cx(
                    "w-full max-w-12 rounded-t-sm border transition-[height]",
                    bar.current ? "border-accent bg-accent" : "border-line-strong bg-surface-2",
                  )}
                  style={{ height: `${bar.heightPct}%` }}
                />
              </div>
              <span
                aria-hidden
                className={cx(
                  "text-[0.6875rem] whitespace-nowrap",
                  bar.current ? "font-medium text-fg" : "text-faint",
                )}
              >
                {axisText}
              </span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

function GoalCallout({ values }: { values: AdRevenueValues }) {
  const goal = values.goal;
  if (!goal) return null;
  const targetText = `${formatMoney(goal.targetMonthly, true)}/mo`;

  if (goal.neededTraffic === null) {
    return (
      <div className="rounded-md border border-line bg-surface px-3.5 py-2.5 text-sm text-muted">
        Enter an RPM above $0 to calculate the traffic needed to reach{" "}
        <strong className="font-semibold text-fg">{targetText}</strong>.
      </div>
    );
  }

  const reached = values.traffic !== null && values.traffic >= goal.neededTraffic;
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-line bg-surface px-3.5 py-2.5 text-sm">
      <span className="text-muted">
        To reach <strong className="font-semibold text-fg">{targetText}</strong> at{" "}
        {formatMoney(values.rpm)} RPM
      </span>
      <span className="tabular font-mono font-semibold text-fg">
        {formatInteger(goal.neededTraffic)} {unitWord(values.unit, goal.neededTraffic !== 1n)}/mo
        {reached ? (
          <span className="ml-2 font-sans text-xs font-medium text-success">· reached</span>
        ) : null}
      </span>
    </div>
  );
}

function RequirementsBridge({
  href,
  traffic,
  monthly,
  unit,
}: {
  href: string;
  traffic: bigint;
  monthly: AdRevenueValues["monthly"];
  unit: TrafficUnit;
}) {
  const trafficText = `${formatCompactCount(traffic)} ${unitWord(unit, traffic !== 1n)}`;
  const revText = monthly && monthly.cents > 0n ? `${formatMoney(monthly, true)}/mo` : null;

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 pt-1 text-sm text-muted">
      <span>
        See which ad networks accept <strong className="font-medium text-fg">{trafficText}</strong>
        {revText ? (
          <>
            {" "}
            &amp; <strong className="font-medium text-fg">{revText}</strong>
          </>
        ) : null}
        .
      </span>
      <Link
        className="inline-flex items-center gap-1.5 rounded-md border border-line-strong px-3 py-1.5 text-xs font-medium text-fg transition-colors hover:bg-surface-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-text"
        href={href}
      >
        Check requirements
        <ArrowRight aria-hidden className="size-3.5" />
      </Link>
    </div>
  );
}
