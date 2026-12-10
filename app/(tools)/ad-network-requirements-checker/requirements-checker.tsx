"use client";

import Link from "next/link";
import { type FormEvent, Fragment, useEffect, useMemo, useRef, useState } from "react";
import { NetworkLogo } from "@/components/ad-networks/network-card";
import { ArrowUpRight, Check, ChevronRight, X } from "@/components/icons";
import { ActionButton } from "@/components/ui/action-button";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { NumberField } from "@/components/ui/number-field";
import { Select } from "@/components/ui/select";
import { StatusMessage } from "@/components/ui/status-message";
import { cx } from "@/components/ui/styles";
import { adNetworkNiches, getAdNetworkNiche } from "@/lib/ad-networks/niches";
import {
  parseRecommendationQuery,
  recommendAdNetworks,
  recommendationShareParams,
  SHARE_QUERY_FIELDS,
  validateRecommendationInput,
} from "@/lib/ad-networks/requirements/engine";
import { estimateMeasures } from "@/lib/ad-networks/requirements/estimate";
import {
  AGE_NEED_KEYS,
  ALSO_NEEDS,
  barText,
  checkedDate,
  checksFor,
  currentLabel,
  growthProgress,
  inputErrorText,
  type NameOf,
  type RequirementCheck,
  reasonText,
  shortBarLabel,
  shortRequirement,
} from "@/lib/ad-networks/requirements/format";
import { adNetworkProfiles } from "@/lib/ad-networks/requirements/profiles";
import type {
  GrowthTarget,
  InputErrorCode,
  InputKey,
  Measures,
  NetworkEntry,
  Recommendation,
  RecommendationInput,
  RecommendationResult,
  RequirementsPageData,
} from "@/lib/ad-networks/requirements/types";

type Raw = Partial<Record<InputKey, string>>;
type FieldErrors = Partial<Record<InputKey, InputErrorCode>>;
type Shown = {
  input: RecommendationInput;
  measures: Measures;
  result: RecommendationResult;
  shareRaw: Raw;
};

const FIELD_ORDER: InputKey[] = [
  "niche",
  "pageviews",
  "tier1Share",
  "adRevenueMonth",
  "visits",
  "visitsUnit",
  "siteAge",
  "current",
  "shareUS",
  "shareGB",
  "shareCA",
  "shareAU",
  "shareNZ",
];

const REFINED_KEYS = new Set<InputKey>([
  "visits",
  "visitsUnit",
  "siteAge",
  "current",
  "shareUS",
  "shareGB",
  "shareCA",
  "shareAU",
  "shareNZ",
]);

const SPLIT_FIELDS: { key: InputKey; label: string }[] = [
  { key: "shareUS", label: "US" },
  { key: "shareGB", label: "UK" },
  { key: "shareCA", label: "Canada" },
  { key: "shareAU", label: "Australia" },
  { key: "shareNZ", label: "New Zealand" },
];
const SPLIT_KEYS = new Set(SPLIT_FIELDS.map((field) => field.key));

const AGE_OPTIONS = [
  { value: "unknown", label: "Not sure" },
  { value: "lt3m", label: "Under 3 months" },
  { value: "3to6m", label: "3 to 6 months" },
  { value: "6to12m", label: "6 to 12 months" },
  { value: "gt12m", label: "Over a year" },
];

const AGE_SHORT: Record<string, string> = {
  lt3m: "<3m",
  "3to6m": "3–6m",
  "6to12m": "6–12m",
  gt12m: "1y+",
};

const VISIT_UNITS = [
  { value: "sessions", label: "Sessions" },
  { value: "visits", label: "Visits" },
  { value: "users", label: "Users" },
];

const LEGACY_SLUGS = new Set(["pubnation", "pubgalaxy"]);
const SHARE_PARAMS = SHARE_QUERY_FIELDS.map(([param]) => param);

function formatList(names: string[]) {
  if (names.length <= 1) return names[0] ?? "";
  if (names.length === 2) return `${names[0]} and ${names[1]}`;
  return `${names.slice(0, -1).join(", ")}, and ${names.at(-1)}`;
}

function suggestCopyFor(
  key: InputKey,
  networkMap: Map<string, NetworkEntry>,
): { text: string; button: string } | null {
  const publishedNames = (slugs: string[]) =>
    slugs.flatMap((slug) => {
      const entry = networkMap.get(slug);
      return entry ? [entry.name] : [];
    });

  if (key === "adRevenueMonth") {
    const names = publishedNames(["mediavine", "publift", "clickio"]);
    return {
      text: names.length
        ? `Add monthly ad revenue to check ${formatList(names)}.`
        : "Add monthly ad revenue to unlock revenue-based networks.",
      button: "Add revenue",
    };
  }
  if (key === "tier1Share") {
    const names = publishedNames(["raptive", "monumetric", "journey-by-mediavine"]);
    return {
      text: names.length
        ? `Add your Tier 1 share to sharpen ${formatList(names)}.`
        : "Add your Tier 1 share to sharpen country-based requirements.",
      button: "Add Tier 1",
    };
  }
  if (key === "siteAge") {
    const names = publishedNames(["raptive", "she-media", "journey-by-mediavine"]);
    return {
      text: names.length
        ? `Add your site age to check ${formatList(names)}.`
        : "Add your site age to check minimum domain age rules.",
      button: "Add site age",
    };
  }
  return null;
}

function updateUrlParams(raw: Raw | null) {
  const url = new URL(window.location.href);
  for (const param of SHARE_PARAMS) url.searchParams.delete(param);
  if (raw) {
    for (const [param, value] of Object.entries(recommendationShareParams(raw))) {
      url.searchParams.set(param, value);
    }
  }
  window.history.replaceState(window.history.state, "", `${url.pathname}${url.search}${url.hash}`);
}

function hasAnyValue(raw: Raw): boolean {
  return FIELD_ORDER.some((key) => key !== "visitsUnit" && Boolean((raw[key] ?? "").trim()));
}

function hasRefinedValue(raw: Raw): boolean {
  return [...REFINED_KEYS].some((key) => key !== "visitsUnit" && Boolean((raw[key] ?? "").trim()));
}

function hasSplitValue(raw: Raw): boolean {
  return [...SPLIT_KEYS].some((key) => Boolean((raw[key] ?? "").trim()));
}

function runEngine(
  raw: Raw,
  data: RequirementsPageData,
): { ok: true; shown: Shown } | { ok: false; errors: FieldErrors } {
  const validated = validateRecommendationInput(raw);
  if (!validated.ok) return { ok: false, errors: validated.errors };
  const input = validated.input;
  const published = new Set(data.networks.map((network) => network.slug));
  const profiles = adNetworkProfiles.filter((profile) => published.has(profile.slug));
  const result = recommendAdNetworks(
    input,
    input.niche === "other" ? null : data.peers[input.niche],
    profiles,
    data.peerTotals,
  );
  const measures = estimateMeasures(input);
  return { ok: true, shown: { input, measures, result, shareRaw: { ...raw } } };
}

function leadSentence(result: RecommendationResult, nameOf: NameOf): string {
  const lead = result.lead;
  switch (lead.kind) {
    case "apply":
      return `Best first pick: ${nameOf(lead.slug).name} (${lead.count} ${lead.count === 1 ? "match" : "matches"}).`;
    case "grow":
      return `Grow toward ${nameOf(lead.slug).name} next.`;
    case "no_step_up":
      return `No clear step up from ${currentLabel(lead.current, nameOf)} right now.`;
    case "none_stand_out":
      return "No network stands out for these numbers yet.";
  }
}

export function RequirementsChecker({ data }: { data: RequirementsPageData }) {
  const [raw, setRaw] = useState<Raw>({});
  const [shown, setShown] = useState<Shown | null>(null);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [stale, setStale] = useState(false);
  const [refineOpen, setRefineOpen] = useState(false);
  const [splitOpen, setSplitOpen] = useState(false);
  const [expanded, setExpanded] = useState<string | null>(null);
  const [announcement, setAnnouncement] = useState("");
  const formRef = useRef<HTMLFormElement>(null);

  const networkMap = useMemo(
    () => new Map(data.networks.map((network) => [network.slug, network])),
    [data.networks],
  );
  const nameOf: NameOf = (slug) =>
    networkMap.get(slug) ?? { name: slug, logo: null, directoryHref: "/ad-networks" };

  const nicheOptions = useMemo(
    () => [
      ...adNetworkNiches.map((niche) => ({ value: niche.slug, label: niche.name })),
      { value: "other", label: "Something else" },
    ],
    [],
  );

  const currentOptions = useMemo(
    () => [
      { value: "none", label: "None" },
      ...data.networks
        .filter((network) => !LEGACY_SLUGS.has(network.slug))
        .map((network) => ({ value: network.slug, label: network.name }))
        .sort((a, b) => a.label.localeCompare(b.label, "en")),
      { value: "pubnation", label: "PubNation" },
      { value: "pubgalaxy", label: "PubGalaxy" },
      { value: "snigel", label: "Snigel (now Publisher Collective)" },
      { value: "other", label: "Another network" },
    ],
    [data.networks],
  );

  // Shared links (?niche=...&pv=...) run immediately on load.
  useEffect(() => {
    const parsed = parseRecommendationQuery(new URL(window.location.href).searchParams);
    if (!parsed.shared) return;
    setRaw(parsed.raw);
    if (hasRefinedValue(parsed.raw)) setRefineOpen(true);
    if (hasSplitValue(parsed.raw)) setSplitOpen(true);
    const outcome = runEngine(parsed.raw, data);
    if (outcome.ok) {
      const map = new Map(data.networks.map((network) => [network.slug, network]));
      const lookup: NameOf = (slug) =>
        map.get(slug) ?? { name: slug, logo: null, directoryHref: "/ad-networks" };
      setShown(outcome.shown);
      setErrors({});
      setStale(false);
      setAnnouncement(leadSentence(outcome.shown.result, lookup));
    } else {
      const onlyMissingRequired = Object.values(outcome.errors).every(
        (code) => code === "required",
      );
      if (onlyMissingRequired) {
        // Partial handoff (e.g. from /ad-revenue-calculator with pv & rev): pre-fill quietly
        // without flashing red errors on load, and focus the missing required field.
        setErrors({});
        const missing = FIELD_ORDER.find((key) => outcome.errors[key] === "required");
        if (missing) {
          requestAnimationFrame(() => {
            formRef.current
              ?.querySelector<HTMLElement>(
                `[data-field="${missing}"] input, [data-field="${missing}"] button, [data-field="${missing}"] select`,
              )
              ?.focus();
          });
        }
      } else {
        setErrors(outcome.errors);
        if (FIELD_ORDER.some((key) => outcome.errors[key] && REFINED_KEYS.has(key))) {
          setRefineOpen(true);
        }
        if (FIELD_ORDER.some((key) => outcome.errors[key] && SPLIT_KEYS.has(key))) {
          setSplitOpen(true);
        }
      }
    }
  }, [data]);

  function update(key: InputKey, next: string) {
    setRaw((prev) => ({ ...prev, [key]: next }));
    if (shown) setStale(true);
    setErrors((prev) => {
      if (!(key in prev) && !(SPLIT_KEYS.has(key) || key === "tier1Share")) return prev;
      const copy = { ...prev };
      delete copy[key];
      if (SPLIT_KEYS.has(key) || key === "tier1Share") delete copy.shareUS;
      return copy;
    });
  }

  function focusField(key: InputKey) {
    if (REFINED_KEYS.has(key)) setRefineOpen(true);
    if (SPLIT_KEYS.has(key)) setSplitOpen(true);
    window.requestAnimationFrame(() => {
      const target = key === "visitsUnit" ? "visits" : key;
      const el = formRef.current?.querySelector<HTMLElement>(`[data-field="${target}"]`);
      if (!el) return;
      if (el.matches("input, button, select")) el.focus();
      else el.querySelector<HTMLElement>("input, button, select")?.focus();
    });
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    const outcome = runEngine(raw, data);
    if (!outcome.ok) {
      setErrors(outcome.errors);
      const first = FIELD_ORDER.find((key) => outcome.errors[key]);
      if (first) focusField(first);
      return;
    }
    setErrors({});
    setShown(outcome.shown);
    setExpanded(null);
    setStale(false);
    updateUrlParams(raw);
    setAnnouncement(leadSentence(outcome.shown.result, nameOf));
  }

  function reset() {
    setRaw({});
    setShown(null);
    setErrors({});
    setStale(false);
    setExpanded(null);
    setRefineOpen(false);
    setSplitOpen(false);
    setAnnouncement("Cleared inputs.");
    updateUrlParams(null);
  }

  const val = (key: InputKey) => raw[key] ?? "";
  const err = (key: InputKey) => (errors[key] ? inputErrorText(errors[key], key) : undefined);
  const splitCount = SPLIT_FIELDS.filter((field) => Boolean(val(field.key).trim())).length;
  const refinedSummary = [
    val("visits").trim() ? `${val("visits").trim()} ${val("visitsUnit") || "sessions"}` : null,
    val("siteAge") ? AGE_SHORT[val("siteAge")] : null,
    val("current") && val("current") !== "none" ? currentLabel(val("current"), nameOf) : null,
    splitCount ? `${splitCount} ${splitCount === 1 ? "country" : "countries"}` : null,
  ]
    .filter(Boolean)
    .join(" · ");

  const dirty = hasAnyValue(raw);

  return (
    <div className="grid gap-10 border-t border-line pt-8 @3xl:grid-cols-[16.5rem_minmax(0,1fr)] @3xl:gap-10">
      <form
        className="flex min-w-0 flex-col gap-3.5 @3xl:border-r @3xl:border-line @3xl:pr-8"
        noValidate
        onSubmit={submit}
        ref={formRef}
      >
        <div data-field="niche">
          <Select
            error={err("niche")}
            label="Niche"
            onChange={(next) => update("niche", next ?? "")}
            options={nicheOptions}
            placeholder="Choose niche"
            value={val("niche") || null}
          />
        </div>

        <div data-field="pageviews">
          <NumberField
            error={err("pageviews")}
            inputMode="numeric"
            label="Pageviews / mo"
            onChange={(event) => update("pageviews", event.target.value)}
            placeholder="e.g. 40,000"
            value={val("pageviews")}
          />
        </div>

        <div data-field="tier1Share">
          <NumberField
            error={err("tier1Share")}
            label="Tier 1 share"
            onChange={(event) => update("tier1Share", event.target.value)}
            placeholder="US, UK, CA, AU, NZ"
            unit="%"
            value={val("tier1Share")}
          />
        </div>

        <div data-field="adRevenueMonth">
          <NumberField
            error={err("adRevenueMonth")}
            label="Ad revenue / mo"
            onChange={(event) => update("adRevenueMonth", event.target.value)}
            placeholder="Optional"
            unit="USD"
            value={val("adRevenueMonth")}
          />
        </div>

        <div className="pt-0.5">
          <button
            aria-expanded={refineOpen}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-sm text-sm font-medium text-muted hover:text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-text"
            onClick={() => setRefineOpen((open) => !open)}
            type="button"
          >
            <ChevronRight
              aria-hidden
              className={cx("size-4 transition-transform", refineOpen && "rotate-90")}
            />
            Refine results
          </button>

          {refineOpen ? (
            <div className="mt-3.5 flex flex-col gap-3.5 border-l border-line pl-3.5">
              <div data-field="visits">
                <NumberField
                  error={err("visits") ?? err("visitsUnit")}
                  inputMode="numeric"
                  label="Visits / mo"
                  onChange={(event) => update("visits", event.target.value)}
                  onUnitChange={(next) => update("visitsUnit", next)}
                  placeholder="Optional"
                  unitValue={val("visitsUnit") || "sessions"}
                  units={VISIT_UNITS}
                  value={val("visits")}
                />
              </div>

              <div data-field="siteAge">
                <Select
                  error={err("siteAge")}
                  label="Site age"
                  onChange={(next) => update("siteAge", !next || next === "unknown" ? "" : next)}
                  options={AGE_OPTIONS}
                  value={val("siteAge") || "unknown"}
                />
              </div>

              <div data-field="current">
                <Select
                  error={err("current")}
                  label="Current network"
                  onChange={(next) => update("current", next ?? "")}
                  options={currentOptions}
                  placeholder="None"
                  searchable
                  value={val("current") || null}
                />
              </div>

              <div>
                <button
                  aria-expanded={splitOpen}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-sm text-xs font-medium text-muted hover:text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-text"
                  onClick={() => setSplitOpen((open) => !open)}
                  type="button"
                >
                  <ChevronRight
                    aria-hidden
                    className={cx("size-3.5 transition-transform", splitOpen && "rotate-90")}
                  />
                  Country split
                  {splitCount ? <span className="font-mono text-faint">({splitCount})</span> : null}
                </button>
                {splitOpen ? (
                  <div className="mt-2.5 grid grid-cols-2 gap-2.5">
                    {SPLIT_FIELDS.map((field) => (
                      <div data-field={field.key} key={field.key}>
                        <NumberField
                          error={field.key === "shareUS" ? err("shareUS") : err(field.key)}
                          label={field.label}
                          onChange={(event) => update(field.key, event.target.value)}
                          placeholder="—"
                          unit="%"
                          value={val(field.key)}
                        />
                      </div>
                    ))}
                  </div>
                ) : null}
              </div>
            </div>
          ) : null}
        </div>

        {!refineOpen && refinedSummary ? (
          <p className="truncate font-mono text-xs text-faint">{refinedSummary}</p>
        ) : null}

        <div className="flex items-center gap-2 pt-1">
          <Button className="flex-1" type="submit" variant="primary">
            Find networks
          </Button>
          {dirty || shown ? (
            <Button onClick={reset} size="md" type="button" variant="ghost">
              Reset
            </Button>
          ) : null}
        </div>
      </form>

      <section aria-label="Matching ad networks" className="@container min-w-0">
        <StatusMessage className={stale ? "mb-4" : "sr-only"}>
          {stale ? "Inputs changed. Click Find networks to update." : announcement}
        </StatusMessage>

        {!shown ? (
          <div className="py-6 @3xl:py-12">
            <EmptyState
              description={`Compare official rules and tracked niche peers across ${data.activeCount} ad networks.`}
              title="Enter your niche and monthly pageviews"
            />
          </div>
        ) : (
          <div className={cx("flex flex-col gap-7 transition-opacity", stale && "opacity-60")}>
            <ResultPane
              expanded={expanded}
              nameOf={nameOf}
              networkMap={networkMap}
              onFocusField={focusField}
              onToggle={(slug) => setExpanded((cur) => (cur === slug ? null : slug))}
              shown={shown}
            />
          </div>
        )}
      </section>
    </div>
  );
}

/* ---------------- results pane (Option C) ---------------- */

function FitStatus({ status }: { status: Recommendation["status"] }) {
  const good = status === "good_fit";
  return (
    <span
      className={cx(
        "inline-flex items-center gap-1.5 text-sm whitespace-nowrap",
        good ? "text-fg" : "text-muted",
      )}
    >
      <span
        aria-hidden
        className={cx("size-1.5 shrink-0 rounded-full", good ? "bg-success" : "bg-warning")}
      />
      {good ? "Good fit" : "Worth a try"}
    </span>
  );
}

function ResultPane({
  shown,
  nameOf,
  networkMap,
  expanded,
  onToggle,
  onFocusField,
}: {
  shown: Shown;
  nameOf: NameOf;
  networkMap: Map<string, NetworkEntry>;
  expanded: string | null;
  onToggle: (key: string) => void;
  onFocusField: (key: InputKey) => void;
}) {
  const { input, measures, result } = shown;
  const { main, more, suggestInput } = result;
  const goodCount = main.filter((card) => card.status === "good_fit").length;
  const tryCount = main.filter((card) => card.status === "worth_a_try").length;
  const nicheLabel =
    input.niche === "other" ? null : (getAdNetworkNiche(input.niche)?.name.toLowerCase() ?? null);
  const suggest = suggestInput ? suggestCopyFor(suggestInput, networkMap) : null;

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-line pb-4">
        {main.length ? (
          <div className="flex flex-wrap items-baseline gap-x-6 gap-y-1">
            {goodCount ? (
              <div>
                <span className="tabular font-display text-2xl font-semibold text-accent-text">
                  {goodCount}
                </span>
                <span className="ml-1.5 text-sm text-muted">
                  {goodCount === 1 ? "good fit" : "good fits"}
                </span>
              </div>
            ) : null}
            {tryCount ? (
              <div>
                <span className="tabular font-display text-2xl font-semibold text-fg">
                  {tryCount}
                </span>
                <span className="ml-1.5 text-sm text-muted">worth a try</span>
              </div>
            ) : null}
            {more.growth.length ? (
              <div>
                <span className="tabular font-display text-2xl font-semibold text-fg">
                  {more.growth.length}
                </span>
                <span className="ml-1.5 text-sm text-muted">next tier</span>
              </div>
            ) : null}
          </div>
        ) : (
          <p className="font-display text-lg font-semibold text-fg">
            {leadSentence(result, nameOf)}
          </p>
        )}
        <ActionButton kind="share" title="Ad network requirements match" variant="ghost" />
      </div>

      {main.length ? (
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-sm">
            <thead>
              <tr className="border-b border-line text-left text-xs font-medium text-faint">
                <th className="py-2 pr-3 pl-0 font-medium" scope="col">
                  Network
                </th>
                <th className="hidden py-2 px-3 font-medium @lg:table-cell" scope="col">
                  Requirement
                </th>
                {nicheLabel ? (
                  <th
                    className="hidden py-2 px-3 text-right font-medium @2xl:table-cell"
                    scope="col"
                  >
                    Tracked in {nicheLabel}
                  </th>
                ) : null}
                <th className="py-2 pr-0 pl-3 text-right font-medium" scope="col">
                  Fit
                </th>
              </tr>
            </thead>
            <tbody>
              {main.map((card) => {
                const rowKey = `${card.slug}:${card.program ?? ""}`;
                const isOpen = expanded === rowKey;
                const info = nameOf(card.slug);
                const reqSummary = shortRequirement(card, input);
                const colSpan = nicheLabel ? 4 : 3;

                return (
                  <Fragment key={rowKey}>
                    <tr
                      className="cursor-pointer border-b border-line transition-colors hover:bg-surface-2/45"
                      onClick={() => onToggle(rowKey)}
                    >
                      <td className="py-3 pr-3 pl-0 align-middle">
                        <div className="flex items-center gap-2.5">
                          <NetworkLogo name={info.name} size="sm" src={info.logo} />
                          <div className="min-w-0">
                            <button
                              aria-expanded={isOpen}
                              className="cursor-pointer text-left font-medium text-fg outline-none focus-visible:underline"
                              onClick={(event) => {
                                event.stopPropagation();
                                onToggle(rowKey);
                              }}
                              type="button"
                            >
                              {info.name}
                              {card.program ? (
                                <span className="ml-1.5 font-mono text-xs font-normal text-faint">
                                  {card.program}
                                </span>
                              ) : null}
                            </button>
                            <p className="mt-0.5 font-mono text-xs text-muted @lg:hidden">
                              {reqSummary}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="hidden py-3 px-3 align-middle font-mono text-xs whitespace-nowrap text-muted @lg:table-cell">
                        {reqSummary}
                      </td>
                      {nicheLabel ? (
                        <td className="tabular hidden py-3 px-3 text-right align-middle font-mono text-xs text-faint @2xl:table-cell">
                          {card.detail.peers !== null
                            ? card.detail.peers.toLocaleString("en-US")
                            : "—"}
                        </td>
                      ) : null}
                      <td className="py-3 pr-0 pl-3 text-right align-middle">
                        <span className="inline-flex items-center justify-end gap-2">
                          <FitStatus status={card.status} />
                          <ChevronRight
                            aria-hidden
                            className={cx(
                              "size-4 shrink-0 text-faint transition-transform",
                              isOpen && "rotate-90 text-fg",
                            )}
                          />
                        </span>
                      </td>
                    </tr>
                    {isOpen ? (
                      <tr className="border-b border-line">
                        <td className="pt-1 pb-4 pl-0 @lg:pl-9" colSpan={colSpan}>
                          <NetworkDrawer
                            card={card}
                            info={info}
                            input={input}
                            measures={measures}
                            nameOf={nameOf}
                            nicheLabel={nicheLabel}
                          />
                        </td>
                      </tr>
                    ) : null}
                  </Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : null}

      {suggest && suggestInput ? (
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-5 text-sm">
          <p className="text-muted">{suggest.text}</p>
          <Button
            onClick={() => onFocusField(suggestInput)}
            size="sm"
            type="button"
            variant="secondary"
          >
            {suggest.button}
          </Button>
        </div>
      ) : null}

      {more.growth.length || more.add.length ? (
        <div
          className={cx(
            "grid gap-8",
            more.growth.length > 0 && more.add.length > 0 && "@xl:grid-cols-[1.25fr_1fr]",
          )}
        >
          {more.growth.length ? (
            <div>
              <h3 className="mb-3 font-mono text-[0.6875rem] font-semibold tracking-wider text-faint uppercase">
                Grow toward next
              </h3>
              <ul className="divide-y divide-line">
                {more.growth.map((target) => (
                  <GrowthRow
                    input={input}
                    key={`${target.slug}:${target.program ?? ""}`}
                    measures={measures}
                    nameOf={nameOf}
                    target={target}
                  />
                ))}
              </ul>
            </div>
          ) : null}

          {more.add.length ? (
            <div>
              <h3 className="mb-3 font-mono text-[0.6875rem] font-semibold tracking-wider text-faint uppercase">
                Add alongside
              </h3>
              <ul className="divide-y divide-line">
                {more.add.map((card) => {
                  const info = nameOf(card.slug);
                  return (
                    <li
                      className="flex items-center justify-between gap-3 py-2.5 first:pt-0"
                      key={card.slug}
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <NetworkLogo name={info.name} size="sm" src={info.logo} />
                        <div className="min-w-0">
                          <Link
                            className="block truncate text-sm font-medium text-fg hover:underline hover:underline-offset-3"
                            href={info.directoryHref}
                            prefetch={false}
                          >
                            {info.name}
                          </Link>
                          <p className="font-mono text-xs text-faint">
                            {card.checkContract
                              ? "Check contract first"
                              : shortRequirement(card, input)}
                          </p>
                        </div>
                      </div>
                      {card.applyUrl ? (
                        <a
                          className="inline-flex shrink-0 items-center gap-1 text-xs font-medium text-accent-text hover:underline hover:underline-offset-3"
                          href={card.applyUrl}
                          rel="noopener noreferrer nofollow"
                          target="_blank"
                        >
                          Apply
                          <ArrowUpRight aria-hidden className="size-3.5" />
                        </a>
                      ) : null}
                    </li>
                  );
                })}
              </ul>
            </div>
          ) : null}
        </div>
      ) : null}

      {more.setup.length ? (
        <div className="border-t border-line pt-6">
          <h3 className="mb-3 font-mono text-[0.6875rem] font-semibold tracking-wider text-faint uppercase">
            For your own ad setup
          </h3>
          <ul className="divide-y divide-line">
            {more.setup.map((card) => {
              const info = nameOf(card.slug);
              return (
                <li
                  className="flex items-center justify-between gap-3 py-2.5 first:pt-0"
                  key={`${card.slug}:${card.program ?? ""}`}
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <NetworkLogo name={info.name} size="sm" src={info.logo} />
                    <div className="min-w-0">
                      <Link
                        className="text-sm font-medium text-fg hover:underline hover:underline-offset-3"
                        href={info.directoryHref}
                        prefetch={false}
                      >
                        {info.name}
                        {card.program ? ` ${card.program}` : ""}
                      </Link>
                      <p className="text-xs text-muted">{reasonText(card, nameOf)}</p>
                    </div>
                  </div>
                  {card.applyUrl ? (
                    <a
                      className="inline-flex shrink-0 items-center gap-1 text-xs font-medium text-accent-text hover:underline hover:underline-offset-3"
                      href={card.applyUrl}
                      rel="noopener noreferrer nofollow"
                      target="_blank"
                    >
                      Apply
                      <ArrowUpRight aria-hidden className="size-3.5" />
                    </a>
                  ) : null}
                </li>
              );
            })}
          </ul>
        </div>
      ) : null}
    </>
  );
}

const CHECK_SR: Record<RequirementCheck["state"], string> = {
  pass: "Meets: ",
  near: "Close or estimated: ",
  below: "Below: ",
  note: "Not entered: ",
};

function CheckIcon({ state }: { state: RequirementCheck["state"] }) {
  if (state === "pass") {
    return <Check aria-hidden className="size-3.5 shrink-0 text-success" strokeWidth={2.5} />;
  }
  if (state === "below") {
    return <X aria-hidden className="size-3.5 shrink-0 text-danger" strokeWidth={2.5} />;
  }
  return (
    <span
      aria-hidden
      className={cx(
        "w-3.5 shrink-0 text-center font-mono text-xs font-semibold",
        state === "near" ? "text-warning" : "text-faint",
      )}
    >
      {state === "near" ? "~" : "•"}
    </span>
  );
}

function NetworkDrawer({
  card,
  info,
  input,
  measures,
  nameOf,
  nicheLabel,
}: {
  card: Recommendation;
  info: ReturnType<NameOf>;
  input: RecommendationInput;
  measures: Measures;
  nameOf: NameOf;
  nicheLabel: string | null;
}) {
  const checks = checksFor(card, input, measures);
  const hasAgeCheck = checks.some((check) => check.label === "Site age");
  const alsoNeeds = hasAgeCheck
    ? card.detail.alsoNeeds.filter((key) => !AGE_NEED_KEYS.has(key))
    : card.detail.alsoNeeds;
  const sources = [...new Map(card.detail.sources.map((s) => [s.url, s])).values()].slice(0, 2);

  return (
    <div className="flex flex-col gap-3 text-[0.8125rem] leading-relaxed">
      <p className="text-muted">{reasonText(card, nameOf)}</p>

      {checks.length ? (
        <ul className="divide-y divide-line border-y border-line">
          {checks.map((check) => (
            <li className="flex items-baseline justify-between gap-4 py-1.5" key={check.label}>
              <span className="flex items-center gap-2">
                <CheckIcon state={check.state} />
                <span className="sr-only">{CHECK_SR[check.state]}</span>
                <span className="text-fg">{check.label}</span>
                <span className="text-faint">({check.rule})</span>
              </span>
              <span className="tabular font-mono text-xs text-fg">{check.yours}</span>
            </li>
          ))}
        </ul>
      ) : null}

      {alsoNeeds.length ? (
        <p className="text-muted">
          <span className="text-faint">Also needs: </span>
          {alsoNeeds.map((key) => ALSO_NEEDS[key] ?? key).join(" · ")}
        </p>
      ) : null}

      {card.detail.peers !== null && nicheLabel ? (
        <p className="text-muted @2xl:hidden">
          <span className="text-faint">Tracked in {nicheLabel}: </span>
          <span className="tabular font-mono text-fg">
            {card.detail.peers.toLocaleString("en-US")}
          </span>
        </p>
      ) : null}

      {sources.length ? (
        <p className="text-xs text-faint">
          <span>Source: </span>
          {sources.map((source, index) => (
            <span key={source.url}>
              {index ? " · " : ""}
              <a
                className="underline decoration-line-strong underline-offset-3 hover:text-fg"
                href={source.url}
                rel="noopener noreferrer nofollow"
                target="_blank"
              >
                {source.label}
              </a>{" "}
              ({checkedDate(source.checkedAt)})
            </span>
          ))}
        </p>
      ) : null}

      <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-1">
        {card.applyUrl ? (
          <a
            className="inline-flex items-center gap-1 font-medium text-accent-text hover:underline hover:underline-offset-3"
            href={card.applyUrl}
            rel="noopener noreferrer nofollow"
            target="_blank"
          >
            Apply to {info.name}
            <ArrowUpRight aria-hidden className="size-3.5" />
          </a>
        ) : null}
        <Link
          className="text-fg underline decoration-line-strong underline-offset-3 hover:decoration-current"
          href={info.directoryHref}
          prefetch={false}
        >
          Full {info.name} profile →
        </Link>
      </div>
    </div>
  );
}

function GrowthRow({
  target,
  input,
  measures,
  nameOf,
}: {
  target: GrowthTarget;
  input: RecommendationInput;
  measures: Measures;
  nameOf: NameOf;
}) {
  const info = nameOf(target.slug);
  const progress = growthProgress(target, input, measures);
  const label = target.program ? `${info.name} ${target.program}` : info.name;

  return (
    <li className="flex flex-col gap-1.5 py-2.5 first:pt-0">
      <div className="flex items-center justify-between gap-3 text-sm">
        <Link
          className="flex min-w-0 items-center gap-2 font-medium text-fg hover:underline hover:underline-offset-3"
          href={info.directoryHref}
          prefetch={false}
        >
          <NetworkLogo name={info.name} size="sm" src={info.logo} />
          <span className="truncate">{label}</span>
        </Link>
        <span className="shrink-0 font-mono text-xs text-muted">
          {shortBarLabel(target.bar, target.slug)}
        </span>
      </div>
      {progress ? (
        <>
          <div
            aria-label={`${label}: ${progress.currentLabel} of ${progress.targetLabel} (${progress.pct}%)`}
            aria-valuemax={100}
            aria-valuemin={0}
            aria-valuenow={progress.pct}
            className="h-1 overflow-hidden rounded-full bg-surface-2"
            role="progressbar"
          >
            <div
              className="h-full rounded-full bg-accent-text"
              style={{ width: `${Math.max(4, progress.pct)}%` }}
            />
          </div>
          <div className="tabular flex justify-between font-mono text-xs text-faint">
            <span>{progress.currentLabel}</span>
            <span>{progress.targetLabel}</span>
          </div>
        </>
      ) : (
        <p className="text-xs text-muted">{barText(target.bar)}</p>
      )}
    </li>
  );
}
