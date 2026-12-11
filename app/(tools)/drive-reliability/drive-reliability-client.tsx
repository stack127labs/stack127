"use client";

import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Checkbox, ChoiceGroup, Switch } from "@/components/ui/choices";
import { DataTable } from "@/components/ui/data-table";
import { EmptyState } from "@/components/ui/empty-state";
import { FilterBar } from "@/components/ui/filter-bar";
import { NumberField } from "@/components/ui/number-field";
import { type BadgeTone, Stats, StatusDot } from "@/components/ui/results";
import { Select } from "@/components/ui/select";
import { TextField } from "@/components/ui/text-field";
import {
  type DriveReliabilitySnapshot,
  type ResolvedDriveReliabilityRow,
  resolveDriveReliability,
} from "@/lib/drive-reliability/engine";

const MAX_PINS = 3;

type Sort = "afr-asc" | "afr-desc" | "drives" | "size" | "age";

const SORTS: { value: Sort; label: string }[] = [
  { value: "afr-asc", label: "Lowest AFR" },
  { value: "afr-desc", label: "Highest AFR" },
  { value: "drives", label: "Most drives" },
  { value: "size", label: "Largest size" },
  { value: "age", label: "Oldest fleet" },
];

const numberFormat = new Intl.NumberFormat("en-US");

/** A pin survives a period change: the row id without its period prefix. */
function pinKey(row: ResolvedDriveReliabilityRow) {
  return row.id.slice(row.periodId.length + 1);
}

function afrTone(afr: number): BadgeTone {
  if (!Number.isFinite(afr)) return "neutral";
  if (afr < 1) return "success";
  if (afr < 2) return "warning";
  return "danger";
}

const toneText: Record<BadgeTone, string> = {
  neutral: "text-fg",
  accent: "text-accent-text",
  success: "text-success",
  warning: "text-warning",
  danger: "text-danger",
};

function range(row: ResolvedDriveReliabilityRow) {
  const { lowPercent, highPercent } = row.evidenceRange;
  if (!Number.isFinite(lowPercent) || !Number.isFinite(highPercent)) return "—";
  return `${lowPercent.toFixed(2)} – ${highPercent.toFixed(2)}%`;
}

function parseTb(value: string): number | null {
  const trimmed = value.trim();
  if (!trimmed) return null;
  const parsed = Number(trimmed);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : null;
}

function sortRows(rows: ResolvedDriveReliabilityRow[], sort: Sort) {
  const by: Record<
    Sort,
    (a: ResolvedDriveReliabilityRow, b: ResolvedDriveReliabilityRow) => number
  > = {
    "afr-asc": (a, b) => a.afrPercent - b.afrPercent,
    "afr-desc": (a, b) => b.afrPercent - a.afrPercent,
    drives: (a, b) => (b.driveCount ?? 0) - (a.driveCount ?? 0),
    size: (a, b) => (b.capacityTb ?? 0) - (a.capacityTb ?? 0),
    age: (a, b) => (b.averageAgeMonths ?? 0) - (a.averageAgeMonths ?? 0),
  };
  return [...rows].sort((a, b) => by[sort](a, b) || a.model.localeCompare(b.model));
}

export function DriveReliabilityClient({ snapshot }: { snapshot: DriveReliabilitySnapshot }) {
  const defaultPeriod =
    snapshot.periods.find((period) => period.isDefault)?.id ?? snapshot.periods[0]?.id ?? "";
  const [search, setSearch] = useState("");
  const [periodId, setPeriodId] = useState(defaultPeriod);
  const [sort, setSort] = useState<Sort>("afr-asc");
  const [brand, setBrand] = useState("");
  const [minTb, setMinTb] = useState("");
  const [maxTb, setMaxTb] = useState("");
  const [showThin, setShowThin] = useState(false);
  const [pins, setPins] = useState<string[]>([]);

  const brands = useMemo(
    () =>
      [
        ...new Set(
          snapshot.rows.filter((row) => row.cohortType === "model").map((row) => row.manufacturer),
        ),
      ].sort(),
    [snapshot],
  );

  // The fleet row and the whole period, before any filter, for the count line.
  const period = useMemo(
    () => resolveDriveReliability(snapshot, { periodId, showSmallCohorts: true }),
    [snapshot, periodId],
  );
  const fleet = period.rows.find((row) => row.cohortType === "fleet") ?? null;

  const filtered = useMemo(() => {
    const resolved = resolveDriveReliability(snapshot, {
      periodId,
      search,
      manufacturer: brand,
      minCapacityTb: parseTb(minTb),
      maxCapacityTb: parseTb(maxTb),
      showSmallCohorts: showThin,
    });
    const models = resolved.rows.filter(
      (row) => row.cohortType === "model" && (showThin || row.evidenceLabel === "Qualified cohort"),
    );
    return sortRows(models, sort);
  }, [snapshot, periodId, search, brand, minTb, maxTb, showThin, sort]);

  const periodModels = period.rows.filter((row) => row.cohortType === "model");
  const pinned = pins
    .map((key) => periodModels.find((row) => pinKey(row) === key))
    .filter((row): row is ResolvedDriveReliabilityRow => Boolean(row));

  const activeFilters =
    Number(Boolean(brand)) +
    Number(parseTb(minTb) !== null) +
    Number(parseTb(maxTb) !== null) +
    Number(showThin);

  function togglePin(row: ResolvedDriveReliabilityRow) {
    const key = pinKey(row);
    const periodKeys = new Set(periodModels.map(pinKey));
    setPins((current) => {
      const visible = current.filter((item) => periodKeys.has(item));
      if (visible.includes(key)) return visible.filter((item) => item !== key);
      if (visible.length >= MAX_PINS) return visible;
      return [...visible, key];
    });
  }

  function clearFilters() {
    setBrand("");
    setMinTb("");
    setMaxTb("");
    setShowThin(false);
  }

  const activeDrives = filtered.reduce((total, row) => total + (row.driveCount ?? 0), 0);
  const countParts = [
    `${filtered.length} ${showThin ? "" : "qualified "}model${filtered.length === 1 ? "" : "s"}`,
    activeDrives ? `${numberFormat.format(activeDrives)} drives` : null,
    fleet ? `fleet AFR ${fleet.afrPercent.toFixed(2)}%` : null,
  ].filter(Boolean);

  return (
    <div className="flex flex-col gap-6 border-t border-line pt-7">
      <FilterBar
        activeFilters={activeFilters}
        count={countParts.join(" · ")}
        filters={
          <>
            <ChoiceGroup
              choices={[
                { value: "", label: "All" },
                ...brands.map((name) => ({ value: name, label: name })),
              ]}
              label="Brand"
              look="chips"
              onChange={(value) => setBrand(String(value))}
              value={brand}
            />
            <div className="grid grid-cols-2 gap-2.5">
              <NumberField
                label="Min size"
                onChange={(event) => setMinTb(event.target.value)}
                placeholder="Any"
                unit="TB"
                value={minTb}
              />
              <NumberField
                label="Max size"
                onChange={(event) => setMaxTb(event.target.value)}
                placeholder="Any"
                unit="TB"
                value={maxTb}
              />
            </div>
            <Switch
              checked={showThin}
              description="Under 500 drives or one failure or less. One failure can swing these a lot."
              label="Show thin cohorts"
              onChange={(event) => setShowThin(event.target.checked)}
            />
          </>
        }
        onClearFilters={clearFilters}
        search={
          <TextField
            autoComplete="off"
            hideLabel
            label="Search drive models"
            onChange={(event) => setSearch(event.target.value)}
            placeholder="ST16000, WUH7218…"
            spellCheck={false}
            type="search"
            value={search}
          />
        }
        sort={
          <>
            <Select
              hideLabel
              label="Period"
              onChange={(value) => setPeriodId(value ?? defaultPeriod)}
              options={snapshot.periods.map((item) => ({ value: item.id, label: item.label }))}
              value={periodId}
            />
            <Select
              hideLabel
              label="Sort"
              onChange={(value) => setSort((value as Sort | null) ?? "afr-asc")}
              options={SORTS}
              value={sort}
            />
          </>
        }
      />

      {pinned.length ? (
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs text-muted">
              Comparing {pinned.length} of {MAX_PINS}
            </span>
            <Button onClick={() => setPins([])} size="sm" variant="ghost">
              Clear
            </Button>
          </div>
          <Stats
            items={pinned.map((row) => ({
              label: (
                <span className="font-mono">
                  {row.model} · {row.capacityTb ?? "—"} TB
                </span>
              ),
              value: (
                <span className={toneText[afrTone(row.afrPercent)]}>
                  {row.afrPercent.toFixed(2)}% AFR
                </span>
              ),
              note: `95% CI: ${range(row)} · ${numberFormat.format(row.driveCount ?? 0)} drives`,
            }))}
            minWidth="14rem"
          />
        </div>
      ) : null}

      {filtered.length ? (
        <DataTable
          columns={[
            {
              key: "model",
              label: "Model",
              sortable: true,
              render: (row: ResolvedDriveReliabilityRow) => {
                const isPinned = pins.includes(pinKey(row));
                return (
                  <Checkbox
                    checked={isPinned}
                    description={`${row.manufacturer}${row.averageAgeMonths !== null ? ` · ${row.averageAgeMonths.toFixed(1)} mo avg` : ""}`}
                    disabled={!isPinned && pinned.length >= MAX_PINS}
                    label={<span className="font-mono text-sm">{row.model}</span>}
                    onChange={() => togglePin(row)}
                  />
                );
              },
            },
            {
              key: "capacityTb",
              label: "Size",
              type: "number",
              sortable: true,
              format: (value) => `${value} TB`,
            },
            {
              key: "driveCount",
              label: "Drives",
              type: "number",
              sortable: true,
              hideBelow: "sm",
            },
            {
              key: "afrPercent",
              label: "AFR",
              type: "number",
              sortable: true,
              render: (row: ResolvedDriveReliabilityRow) => (
                <span className={toneText[afrTone(row.afrPercent)]}>
                  {row.afrPercent.toFixed(2)}%
                </span>
              ),
            },
            {
              key: "range",
              label: "95% CI",
              type: "number",
              value: (row: ResolvedDriveReliabilityRow) => row.evidenceRange.highPercent,
              render: (row: ResolvedDriveReliabilityRow) => (
                <span className="text-muted">{range(row)}</span>
              ),
              hideBelow: "md",
            },
            {
              key: "cohort",
              label: "Cohort",
              value: (row: ResolvedDriveReliabilityRow) => row.evidenceLabel,
              render: (row: ResolvedDriveReliabilityRow) =>
                row.evidenceLabel === "Qualified cohort" ? (
                  <StatusDot tone="success">Qualified</StatusDot>
                ) : row.evidenceLabel === "Thin cohort" ? (
                  <StatusDot muted tone="warning">
                    Thin
                  </StatusDot>
                ) : (
                  <StatusDot muted tone="neutral">
                    Below threshold
                  </StatusDot>
                ),
              hideBelow: "sm",
            },
          ]}
          label={`Hard drive failure rates, ${period.period?.label ?? ""}`}
          rowKey="id"
          rows={filtered}
        />
      ) : (
        <EmptyState
          action={
            periodModels.length ? (
              <Button
                onClick={() => {
                  setSearch("");
                  clearFilters();
                }}
              >
                Show all models
              </Button>
            ) : (
              <Button onClick={() => setPeriodId(defaultPeriod)}>Back to latest quarter</Button>
            )
          }
          description={
            periodModels.length
              ? "Try a shorter model number, or clear the size and brand filters."
              : "Backblaze only published a fleet-wide total for this period, not per-model rows."
          }
          title={periodModels.length ? "No drives match these filters" : "No model data here"}
        />
      )}

      <p className="text-xs text-faint">
        Source:{" "}
        <a
          className="underline decoration-line-strong underline-offset-2 hover:text-fg"
          href={snapshot.sourceReportUrl}
          rel="noopener"
          target="_blank"
        >
          {snapshot.sourceName}
        </a>
        {period.period ? `, ${period.period.label}` : ""}. Checked {snapshot.sourceCheckedAt}. AFR =
        failures × 365 ÷ drive days.
      </p>
    </div>
  );
}
