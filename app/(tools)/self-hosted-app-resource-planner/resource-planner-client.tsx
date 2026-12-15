"use client";

import { type FormEvent, useEffect, useMemo, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { DataTable } from "@/components/ui/data-table";
import { Disclosure } from "@/components/ui/disclosure";
import { EmptyState } from "@/components/ui/empty-state";
import { ProgressBar } from "@/components/ui/meter";
import { NumberField } from "@/components/ui/number-field";
import { Stats, StatusDot } from "@/components/ui/results";
import { StatusMessage } from "@/components/ui/status-message";
import { cx } from "@/components/ui/styles";
import { TextField } from "@/components/ui/text-field";
import type { ResourcePlannerAppSummary } from "@/lib/self-hosted-app-resource-planner/data";
import {
  calculateSelfHostedResourcePlan,
  DEFAULT_HEADROOM_PERCENT,
  formatResourcePlannerAvailable,
  formatResourcePlannerDisplayValue,
  formatResourcePlannerRange,
  type ResourcePlannerCatalogue,
  type ResourcePlannerCatalogueEntry,
  type ResourcePlannerFit,
  type ResourcePlannerResult,
  type ResourcePlannerRowInput,
} from "@/lib/self-hosted-app-resource-planner/engine";

type StarterApp = {
  slug: string;
  name: string;
};

type Props = {
  initialCatalogue: ResourcePlannerCatalogue;
  starterApps: StarterApp[];
  defaultSlugs: string[];
};

type ShownPlan = {
  plan: ResourcePlannerResult;
  rows: ResourcePlannerRowInput[];
  ramBudgetGiB: string;
  storageBudgetGb: string;
};

function fitBadge(fit: ResourcePlannerFit): {
  label: string;
  tone: "success" | "warning" | "danger" | "neutral";
} {
  if (fit === "within") return { label: "Fits", tone: "success" };
  if (fit === "tight") return { label: "Tight fit", tone: "warning" };
  if (fit === "over") return { label: "Over budget", tone: "danger" };
  return { label: "Partial data", tone: "neutral" };
}

function overallFit(
  ramFit: ResourcePlannerFit,
  storageFit: ResourcePlannerFit,
): ResourcePlannerFit {
  if (ramFit === "over" || storageFit === "over") return "over";
  if (ramFit === "tight" || storageFit === "tight") return "tight";
  if (ramFit === "unknown" || storageFit === "unknown") return "unknown";
  return "within";
}

function formatContribution(min: number | null, max: number | null, dimension: "ram" | "storage") {
  if (min === null || max === null) return "Unknown";
  if (min === max) return formatResourcePlannerDisplayValue(min, dimension);
  return `${formatResourcePlannerDisplayValue(min, dimension)} – ${formatResourcePlannerDisplayValue(max, dimension)}`;
}

export function ResourcePlannerClient({ initialCatalogue, starterApps, defaultSlugs }: Props) {
  const [catalogue, setCatalogue] = useState<ResourcePlannerCatalogue>(initialCatalogue);
  const [rows, setRows] = useState<ResourcePlannerRowInput[]>([]);
  const nextRowIdRef = useRef(1);
  const [ramBudgetGiB, setRamBudgetGiB] = useState("");
  const [storageBudgetGb, setStorageBudgetGb] = useState("");
  const [headroomPercent, setHeadroomPercent] = useState("");

  // Submitted result state
  const [shown, setShown] = useState<ShownPlan | null>(null);
  const [stale, setStale] = useState(false);

  // Search state
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<ResourcePlannerAppSummary[]>([]);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [loadingSlugs, setLoadingSlugs] = useState<Record<string, boolean>>({});
  const inFlightSlugsRef = useRef<Set<string>>(new Set());
  const searchAbortRef = useRef<AbortController | null>(null);
  const prefilledFromQueryRef = useRef(false);

  // Preload curated apps when arriving from /apps/[slug]?apps=<slug>.
  useEffect(() => {
    if (prefilledFromQueryRef.current) return;

    const params = new URLSearchParams(window.location.search);
    const raw = params.get("apps");
    if (!raw) {
      prefilledFromQueryRef.current = true;
      return;
    }

    const requestedSlugs = [
      ...new Set(
        raw
          .split(",")
          .map((item) => item.trim().toLowerCase())
          .filter((item) => /^[a-z0-9][a-z0-9._-]*$/.test(item)),
      ),
    ].slice(0, 12);
    if (requestedSlugs.length === 0) {
      prefilledFromQueryRef.current = true;
      return;
    }

    let cancelled = false;
    const controller = new AbortController();
    (async () => {
      const loaded: ResourcePlannerCatalogueEntry[] = [];
      for (const slug of requestedSlugs) {
        if (cancelled) return;
        const existing = initialCatalogue[slug];
        if (existing) {
          loaded.push(existing);
          continue;
        }
        try {
          const res = await fetch(`/api/resource-planner-app/${encodeURIComponent(slug)}`, {
            signal: controller.signal,
          });
          if (!res.ok) continue;
          const entry = (await res.json()) as ResourcePlannerCatalogueEntry;
          if (!cancelled) loaded.push(entry);
        } catch {
          // Ignore individual prefill lookup errors and aborts.
        }
      }
      if (cancelled) return;
      prefilledFromQueryRef.current = true;
      if (loaded.length === 0) return;
      setCatalogue((prev) => {
        const next = { ...prev };
        for (const entry of loaded) next[entry.slug] = entry;
        return next;
      });
      setRows((prev) => {
        const present = new Set(
          prev.filter((row) => row.kind === "curated" && row.appSlug).map((row) => row.appSlug),
        );
        const additions: ResourcePlannerRowInput[] = [];
        for (const entry of loaded) {
          if (present.has(entry.slug)) continue;
          additions.push({
            id: `row-${nextRowIdRef.current++}`,
            kind: "curated",
            appSlug: entry.slug,
            name: entry.name,
            quantity: "1",
            ramMinGiB: "",
            ramMaxGiB: "",
            storageMinGb: "",
            storageMaxGb: "",
          });
        }
        return additions.length > 0 ? [...prev, ...additions] : prev;
      });
    })();

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [initialCatalogue]);

  // Custom app form state
  const [customName, setCustomName] = useState("");
  const [customRamMin, setCustomRamMin] = useState("0.5");
  const [customRamMax, setCustomRamMax] = useState("1");
  const [customDiskMin, setCustomDiskMin] = useState("2");
  const [customDiskMax, setCustomDiskMax] = useState("10");
  const [customError, setCustomError] = useState<string | null>(null);

  useEffect(() => {
    const trimmed = searchQuery.trim();
    if (trimmed.length < 2) {
      searchAbortRef.current?.abort();
      setSearchResults([]);
      setSearching(false);
      setSearchError(null);
      return;
    }

    const timer = setTimeout(async () => {
      searchAbortRef.current?.abort();
      const controller = new AbortController();
      searchAbortRef.current = controller;
      setSearching(true);
      setSearchError(null);

      try {
        const res = await fetch(`/api/resource-planner-index?q=${encodeURIComponent(trimmed)}`, {
          signal: controller.signal,
        });
        if (!res.ok) {
          setSearchResults([]);
          setSearchError("Could not search the app catalog right now.");
          return;
        }
        const data = (await res.json()) as ResourcePlannerAppSummary[];
        setSearchResults(data.slice(0, 12));
      } catch (caught) {
        if (caught instanceof DOMException && caught.name === "AbortError") return;
        setSearchError("Network error while searching apps.");
      } finally {
        if (searchAbortRef.current === controller) setSearching(false);
      }
    }, 220);

    return () => clearTimeout(timer);
  }, [searchQuery]);

  function runPlan(
    nextRows: ResourcePlannerRowInput[],
    nextRam: string,
    nextStorage: string,
    nextHeadroom: string,
    nextCatalogue: ResourcePlannerCatalogue = catalogue,
  ) {
    const effectiveHeadroom = nextHeadroom.trim() || DEFAULT_HEADROOM_PERCENT;
    const plan = calculateSelfHostedResourcePlan(
      {
        rows: nextRows,
        ramBudgetGiB: nextRam,
        storageBudgetGb: nextStorage,
        headroomPercent: effectiveHeadroom,
      },
      nextCatalogue,
    );
    setShown({
      plan,
      rows: nextRows,
      ramBudgetGiB: nextRam.trim(),
      storageBudgetGb: nextStorage.trim(),
    });
    setStale(false);
  }

  async function addCuratedApp(slug: string, fallbackName: string) {
    if (inFlightSlugsRef.current.has(slug)) return;

    let entry: ResourcePlannerCatalogueEntry | undefined = catalogue[slug];
    if (!entry) {
      inFlightSlugsRef.current.add(slug);
      setLoadingSlugs((prev) => ({ ...prev, [slug]: true }));
      setSearchError(null);
      try {
        const res = await fetch(`/api/resource-planner-app/${encodeURIComponent(slug)}`);
        if (!res.ok) {
          setSearchError(`Could not load resource estimates for ${fallbackName}.`);
          return;
        }
        entry = (await res.json()) as ResourcePlannerCatalogueEntry;
        setCatalogue((prev) => ({ ...prev, [slug]: entry as ResourcePlannerCatalogueEntry }));
      } catch {
        setSearchError(`Network error while loading ${fallbackName}.`);
        return;
      } finally {
        inFlightSlugsRef.current.delete(slug);
        setLoadingSlugs((prev) => {
          const next = { ...prev };
          delete next[slug];
          return next;
        });
      }
    }

    const resolvedName = entry.name;
    setRows((prev) => {
      const existing = prev.find((row) => row.kind === "curated" && row.appSlug === slug);
      if (existing) {
        const nextQty = Math.min(99, (Number(existing.quantity) || 1) + 1);
        return prev.map((row) =>
          row.id === existing.id ? { ...row, quantity: String(nextQty) } : row,
        );
      }
      const rowId = `row-${nextRowIdRef.current++}`;
      return [
        ...prev,
        {
          id: rowId,
          kind: "curated",
          appSlug: slug,
          name: resolvedName,
          quantity: "1",
          ramMinGiB: "",
          ramMaxGiB: "",
          storageMinGb: "",
          storageMaxGb: "",
        },
      ];
    });
    setSearchQuery("");
    setSearchResults([]);
    if (shown) setStale(true);
  }

  function toggleStarterApp(app: StarterApp) {
    const existing = rows.find((row) => row.kind === "curated" && row.appSlug === app.slug);
    if (existing) {
      setRows((prev) => prev.filter((row) => row.id !== existing.id));
      if (shown) setStale(true);
    } else {
      void addCuratedApp(app.slug, app.name);
    }
  }

  function loadStarterStack() {
    const picked = defaultSlugs.filter((slug) => Boolean(catalogue[slug]));
    const starterRows: ResourcePlannerRowInput[] = picked.map((slug) => ({
      id: `row-${nextRowIdRef.current++}`,
      kind: "curated",
      appSlug: slug,
      name: catalogue[slug].name,
      quantity: "1",
      ramMinGiB: "",
      ramMaxGiB: "",
      storageMinGb: "",
      storageMaxGb: "",
    }));
    const sampleRam = "16";
    const sampleStorage = "500";
    const sampleHeadroom = DEFAULT_HEADROOM_PERCENT;
    setRows(starterRows);
    setRamBudgetGiB(sampleRam);
    setStorageBudgetGb(sampleStorage);
    setHeadroomPercent(sampleHeadroom);
    runPlan(starterRows, sampleRam, sampleStorage, sampleHeadroom, catalogue);
  }

  function addCustomApp() {
    const clean = customName.trim();
    if (!clean) {
      setCustomError("Enter an app name before adding.");
      return;
    }
    const rMin = customRamMin.trim();
    const rMax = customRamMax.trim();
    const dMin = customDiskMin.trim();
    const dMax = customDiskMax.trim();
    const numOk = (raw: string, min: number, max: number) => {
      if (!/^(?:0|[1-9]\d*)(?:\.\d+)?$/.test(raw)) return false;
      const n = Number(raw);
      return Number.isFinite(n) && n >= min && n <= max;
    };
    if ((rMin !== "" || rMax !== "") && (!numOk(rMin, 0.05, 4096) || !numOk(rMax, 0.05, 4096))) {
      setCustomError("Enter valid RAM bounds between 0.05 and 4096 GiB (or leave both blank).");
      return;
    }
    if (rMin !== "" && rMax !== "" && Number(rMax) < Number(rMin)) {
      setCustomError("RAM max must be at least RAM min.");
      return;
    }
    if ((dMin !== "" || dMax !== "") && (!numOk(dMin, 0.1, 100000) || !numOk(dMax, 0.1, 100000))) {
      setCustomError("Enter valid disk bounds between 0.1 and 100000 GB (or leave both blank).");
      return;
    }
    if (dMin !== "" && dMax !== "" && Number(dMax) < Number(dMin)) {
      setCustomError("Disk max must be at least disk min.");
      return;
    }
    setCustomError(null);
    const rowId = `custom-${nextRowIdRef.current++}`;
    setRows((prev) => [
      ...prev,
      {
        id: rowId,
        kind: "custom",
        appSlug: "",
        name: clean,
        quantity: "1",
        ramMinGiB: rMin,
        ramMaxGiB: rMax,
        storageMinGb: dMin,
        storageMaxGb: dMax,
      },
    ]);
    setCustomName("");
    if (shown) setStale(true);
  }

  function stepQty(id: string, delta: number) {
    setRows((prev) =>
      prev.map((row) => {
        if (row.id !== id) return row;
        const next = Math.max(1, Math.min(99, (Number(row.quantity) || 1) + delta));
        return { ...row, quantity: String(next) };
      }),
    );
    if (shown) setStale(true);
  }

  function removeRow(id: string) {
    setRows((prev) => prev.filter((row) => row.id !== id));
    if (shown) setStale(true);
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    runPlan(rows, ramBudgetGiB, storageBudgetGb, headroomPercent, catalogue);
  }

  function reset() {
    setRows([]);
    setRamBudgetGiB("");
    setStorageBudgetGb("");
    setHeadroomPercent("");
    setSearchQuery("");
    setSearchResults([]);
    setSearchError(null);
    setCustomError(null);
    setShown(null);
    setStale(false);
  }

  const selectedSlugs = useMemo(
    () => new Set(rows.filter((row) => row.kind === "curated").map((row) => row.appSlug)),
    [rows],
  );

  const dirty =
    rows.length > 0 ||
    ramBudgetGiB.trim() !== "" ||
    storageBudgetGb.trim() !== "" ||
    headroomPercent.trim() !== "";

  const issueFor = (field: string) =>
    shown && !stale && shown.plan.status === "invalid"
      ? shown.plan.issues.find((issue) => issue.field === field)?.message
      : undefined;

  const validPlan = shown?.plan.status === "valid" ? shown.plan : null;
  const combinedFit = validPlan
    ? overallFit(validPlan.values.ram.fit, validPlan.values.storage.fit)
    : null;
  const combinedBadge = combinedFit ? fitBadge(combinedFit) : null;

  return (
    <div className="grid gap-10 border-t border-line pt-7 @3xl:grid-cols-[19rem_minmax(0,1fr)] @3xl:gap-10">
      {/* Flat left stack picker directly on --bg */}
      <form
        className="flex min-w-0 flex-col gap-3.5 @3xl:border-r @3xl:border-line @3xl:pr-8"
        noValidate
        onSubmit={handleSubmit}
      >
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[0.8125rem] font-medium text-fg">Add apps</span>
            <button
              className="cursor-pointer text-xs text-muted underline decoration-line-strong underline-offset-2 hover:text-fg"
              onClick={loadStarterStack}
              type="button"
            >
              Try starter stack
            </button>
          </div>
          <TextField
            autoComplete="off"
            error={searchError}
            hideLabel
            label="Add apps"
            onChange={(event) => setSearchQuery(event.target.value)}
            placeholder="Search 4,800+ apps…"
            type="search"
            value={searchQuery}
          />

          {searching ? (
            <p className="text-xs text-muted">Searching app catalog…</p>
          ) : searchResults.length > 0 ? (
            <div className="flex max-h-52 flex-col divide-y divide-line overflow-y-auto rounded-md border border-line bg-surface">
              {searchResults.map((item) => {
                const isSelected = selectedSlugs.has(item.slug);
                const busy = Boolean(loadingSlugs[item.slug]);
                return (
                  <button
                    className="flex cursor-pointer items-center justify-between gap-2 px-3 py-2 text-left text-sm transition-colors hover:bg-surface-2 disabled:opacity-50"
                    disabled={busy}
                    key={item.slug}
                    onClick={() => void addCuratedApp(item.slug, item.name)}
                    type="button"
                  >
                    <span className="min-w-0 truncate text-fg">{item.name}</span>
                    <span className="shrink-0 font-mono text-xs text-accent-text">
                      {busy ? "Adding…" : isSelected ? "+1" : "+ Add"}
                    </span>
                  </button>
                );
              })}
            </div>
          ) : searchQuery.trim().length >= 2 && !searchError ? (
            <p className="text-xs text-muted">
              No curated app matched &ldquo;{searchQuery.trim()}&rdquo;. Add it below as a custom
              app.
            </p>
          ) : null}
        </div>

        <div className="flex flex-wrap gap-1.5">
          {starterApps.map((app) => {
            const active = selectedSlugs.has(app.slug);
            return (
              <button
                aria-pressed={active}
                className={cx(
                  "cursor-pointer rounded-full border px-2.5 py-1 text-xs transition-colors",
                  active
                    ? "border-accent-text bg-surface-2 font-medium text-fg"
                    : "border-line-strong text-muted hover:text-fg",
                )}
                disabled={Boolean(loadingSlugs[app.slug])}
                key={app.slug}
                onClick={() => toggleStarterApp(app)}
                type="button"
              >
                {app.name}
              </button>
            );
          })}
        </div>

        {rows.length > 0 ? (
          <div className="flex flex-col divide-y divide-line border-y border-line py-1">
            {rows.map((row) => (
              <div className="flex items-center justify-between gap-2 py-1.5 text-xs" key={row.id}>
                <span className="min-w-0 truncate text-fg">{row.name}</span>
                <div className="flex shrink-0 items-center gap-1">
                  <button
                    aria-label={`Decrease ${row.name} count`}
                    className="size-5 cursor-pointer rounded-sm border border-line bg-bg font-mono text-xs text-muted hover:text-fg"
                    onClick={() => stepQty(row.id, -1)}
                    type="button"
                  >
                    −
                  </button>
                  <span className="tabular w-4 text-center font-mono text-xs text-fg">
                    {row.quantity}
                  </span>
                  <button
                    aria-label={`Increase ${row.name} count`}
                    className="size-5 cursor-pointer rounded-sm border border-line bg-bg font-mono text-xs text-muted hover:text-fg"
                    onClick={() => stepQty(row.id, 1)}
                    type="button"
                  >
                    +
                  </button>
                  <button
                    aria-label={`Remove ${row.name}`}
                    className="ml-0.5 cursor-pointer px-1 text-sm text-faint hover:text-fg"
                    onClick={() => removeRow(row.id)}
                    type="button"
                  >
                    ×
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : null}

        <div className="grid grid-cols-2 gap-2.5 pt-1">
          <NumberField
            error={issueFor("ramBudgetGiB")}
            label="Your RAM"
            onChange={(event) => {
              setRamBudgetGiB(event.target.value);
              if (shown) setStale(true);
            }}
            placeholder="16"
            unit="GiB"
            value={ramBudgetGiB}
          />
          <NumberField
            error={issueFor("storageBudgetGb")}
            label="Storage"
            onChange={(event) => {
              setStorageBudgetGb(event.target.value);
              if (shown) setStale(true);
            }}
            placeholder="500"
            unit="GB"
            value={storageBudgetGb}
          />
        </div>

        <NumberField
          error={issueFor("headroomPercent")}
          label={
            <span>
              OS headroom <span className="font-normal text-faint">optional</span>
            </span>
          }
          onChange={(event) => {
            setHeadroomPercent(event.target.value);
            if (shown) setStale(true);
          }}
          placeholder={DEFAULT_HEADROOM_PERCENT}
          unit="%"
          value={headroomPercent}
        />

        <Disclosure title="Add custom app">
          <div className="flex flex-col gap-3">
            <TextField
              error={customError}
              label="App name"
              onChange={(event) => {
                setCustomName(event.target.value);
                if (customError) setCustomError(null);
              }}
              placeholder="My custom service"
              value={customName}
            />
            <div className="grid grid-cols-2 gap-2">
              <NumberField
                label="RAM min"
                onChange={(event) => setCustomRamMin(event.target.value)}
                unit="GiB"
                value={customRamMin}
              />
              <NumberField
                label="RAM max"
                onChange={(event) => setCustomRamMax(event.target.value)}
                unit="GiB"
                value={customRamMax}
              />
              <NumberField
                label="Disk min"
                onChange={(event) => setCustomDiskMin(event.target.value)}
                unit="GB"
                value={customDiskMin}
              />
              <NumberField
                label="Disk max"
                onChange={(event) => setCustomDiskMax(event.target.value)}
                unit="GB"
                value={customDiskMax}
              />
            </div>
            <Button onClick={addCustomApp} size="sm" type="button" variant="secondary">
              Add custom app
            </Button>
          </div>
        </Disclosure>

        <div className="flex items-center gap-2 pt-1">
          <Button className="flex-1" type="submit" variant="primary">
            Calculate
          </Button>
          {dirty || shown ? (
            <Button onClick={reset} size="md" type="button" variant="ghost">
              Reset
            </Button>
          ) : null}
        </div>
      </form>

      {/* Right capacity dashboard directly on --bg */}
      <section aria-label="Estimated stack resources" className="min-w-0">
        {stale ? (
          <StatusMessage className="mb-4" tone="neutral">
            Stack or host budget changed. Click Calculate to update.
          </StatusMessage>
        ) : null}

        {!shown ? (
          <div className="py-6 @3xl:py-12">
            <EmptyState
              action={
                <Button onClick={loadStarterStack} size="sm" variant="secondary">
                  Try homelab starter (Immich + Jellyfin + Vaultwarden)
                </Button>
              }
              description="Totals documented RAM and disk ranges across 4,800+ self-hosted apps and checks fit against your VPS or mini PC after OS headroom."
              title="Pick apps on the left to plan your host"
            />
          </div>
        ) : shown.plan.status === "invalid" ? (
          <StatusMessage tone="danger">
            {shown.plan.issues.map((issue) => issue.message).join(" ")}
          </StatusMessage>
        ) : validPlan ? (
          <div className={cx("flex flex-col gap-5 transition-opacity", stale && "opacity-60")}>
            <Stats
              items={[
                {
                  label: "RAM estimate",
                  value: formatResourcePlannerRange(validPlan.values.ram, "ram"),
                  note: `${formatResourcePlannerAvailable(validPlan.values.ram, "ram")} usable`,
                },
                {
                  label: "Storage estimate",
                  value: formatResourcePlannerRange(validPlan.values.storage, "storage"),
                  note: `${formatResourcePlannerAvailable(validPlan.values.storage, "storage")} usable`,
                },
                {
                  label: `${shown.ramBudgetGiB} GiB fit`,
                  value: combinedBadge ? (
                    <StatusDot tone={combinedBadge.tone}>{combinedBadge.label}</StatusDot>
                  ) : (
                    "—"
                  ),
                  note:
                    validPlan.values.bindingResource === "ram"
                      ? "RAM is tighter"
                      : validPlan.values.bindingResource === "storage"
                        ? "Storage is tighter"
                        : `${validPlan.values.headroomPercent}% OS headroom`,
                },
              ]}
            />

            <div className="flex flex-col gap-3.5">
              <ProgressBar
                label={`Peak RAM vs ${shown.ramBudgetGiB} GiB host (after ${validPlan.values.headroomPercent}% OS headroom)`}
                max={Math.max(1, validPlan.values.ram.availableMb ?? 1)}
                tone={fitBadge(validPlan.values.ram.fit).tone}
                value={validPlan.values.ram.knownMaxMb ?? 0}
                valueText={`${formatResourcePlannerDisplayValue(validPlan.values.ram.knownMaxMb ?? 0, "ram")} / ${formatResourcePlannerAvailable(validPlan.values.ram, "ram")}`}
              />
              <ProgressBar
                label={`Peak Storage vs ${shown.storageBudgetGb} GB host (after ${validPlan.values.headroomPercent}% OS headroom)`}
                max={Math.max(1, validPlan.values.storage.availableGb ?? 1)}
                tone={fitBadge(validPlan.values.storage.fit).tone}
                value={validPlan.values.storage.knownMaxGb ?? 0}
                valueText={`${formatResourcePlannerDisplayValue(validPlan.values.storage.knownMaxGb ?? 0, "storage")} / ${formatResourcePlannerAvailable(validPlan.values.storage, "storage")}`}
              />
            </div>

            {combinedFit === "over" ? (
              <StatusMessage tone="danger">
                Even the minimum{" "}
                {validPlan.values.bindingResource === "storage" ? "storage" : "RAM"} baseline
                exceeds your usable host budget after reserving {validPlan.values.headroomPercent}%
                for the OS.
              </StatusMessage>
            ) : combinedFit === "tight" ? (
              <StatusMessage tone="warning">
                Minimum baseline fits, but peak{" "}
                {validPlan.values.bindingResource === "storage" ? "storage" : "RAM"} demand exceeds
                your usable host budget after {validPlan.values.headroomPercent}% OS headroom.
              </StatusMessage>
            ) : null}

            <DataTable
              columns={[
                {
                  key: "name",
                  label: "App",
                  render: (row: ResourcePlannerRowInput) => {
                    const ramEntry = validPlan.values.ram.contributions.find(
                      (c) => c.id === row.id,
                    );
                    return (
                      <div className="flex flex-col">
                        <span className="font-medium text-fg">{row.name}</span>
                        <span className="text-[0.6875rem] text-faint">
                          {ramEntry?.evidence === "reviewed"
                            ? `Curated (${ramEntry.confidence})`
                            : ramEntry?.evidence === "user-supplied"
                              ? "Custom"
                              : "Partial"}
                        </span>
                      </div>
                    );
                  },
                },
                {
                  key: "quantity",
                  label: "Qty",
                  type: "number",
                  render: (row: ResourcePlannerRowInput) => (
                    <span className="tabular font-mono text-xs text-muted">{row.quantity}</span>
                  ),
                },
                {
                  key: "ram",
                  label: "RAM",
                  type: "number",
                  render: (row: ResourcePlannerRowInput) => {
                    const entry = validPlan.values.ram.contributions.find((c) => c.id === row.id);
                    return (
                      <span className="tabular font-mono text-xs text-fg">
                        {formatContribution(entry?.min ?? null, entry?.max ?? null, "ram")}
                      </span>
                    );
                  },
                },
                {
                  key: "storage",
                  label: "Storage",
                  type: "number",
                  render: (row: ResourcePlannerRowInput) => {
                    const entry = validPlan.values.storage.contributions.find(
                      (c) => c.id === row.id,
                    );
                    return (
                      <span className="tabular font-mono text-xs text-muted">
                        {formatContribution(entry?.min ?? null, entry?.max ?? null, "storage")}
                      </span>
                    );
                  },
                },
              ]}
              label="Selected self-hosted apps"
              rowKey="id"
              rows={shown.rows}
            />
          </div>
        ) : null}
      </section>
    </div>
  );
}
