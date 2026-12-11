"use client";

import Link from "next/link";
import { type FormEvent, useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { ChoiceGroup } from "@/components/ui/choices";
import { DataTable } from "@/components/ui/data-table";
import { EmptyState } from "@/components/ui/empty-state";
import { type Segment, SplitBar } from "@/components/ui/meter";
import { NumberField } from "@/components/ui/number-field";
import { RepeatableList } from "@/components/ui/repeatable-list";
import { type BadgeTone, Stats, StatusDot } from "@/components/ui/results";
import { StatusMessage } from "@/components/ui/status-message";
import { cx } from "@/components/ui/styles";
import { bytesFromUnit, formatBytes } from "@/lib/storage/bytes";
import {
  calculateRaidCapacity,
  type RaidCalculationValues,
  type RaidLevel,
  raidLevelDetails,
  raidLevels,
} from "@/lib/storage/raid";
import type { StorageDrive } from "@/lib/storage/types";

type SizeUnit = "TB" | "TiB";
type Mode = "uniform" | "mixed";
type DriveRow = { id: string; count: string; size: string };

type Draft = {
  level: RaidLevel | "";
  mode: Mode;
  drives: string;
  size: string;
  unit: SizeUnit;
  rows: DriveRow[];
  span: string;
};

type Errors = Partial<Record<"level" | "drives" | "size" | "rows" | "span", string>>;

type Compare = {
  level: RaidLevel;
  name: string;
  usable: bigint;
  efficiency: number;
  guaranteed: number;
  maximum: number;
  write: number;
};

type Shown = {
  values: RaidCalculationValues;
  compare: Compare[];
  issues: string[];
  bridge: { level: RaidLevel; drives: number; sizeTb: string };
};

const UNITS = [
  { value: "TB", label: "TB" },
  { value: "TiB", label: "TiB" },
];

const COMPARE_LEVELS: RaidLevel[] = [
  "raid0",
  "raid1",
  "raid5",
  "raid6",
  "raid10",
  "raid50",
  "raid60",
];

const EMPTY: Draft = {
  level: "",
  mode: "uniform",
  drives: "",
  size: "",
  unit: "TB",
  rows: [
    { id: "row-1", count: "", size: "" },
    { id: "row-2", count: "", size: "" },
  ],
  span: "",
};

const PRESET: Draft = { ...EMPTY, level: "raid6", drives: "6", size: "12" };

function isLevel(value: unknown): value is RaidLevel {
  return typeof value === "string" && (raidLevels as readonly string[]).includes(value);
}

function parseCount(raw: string) {
  const trimmed = raw.trim();
  if (!/^\d+$/.test(trimmed)) return null;
  const value = Number(trimmed);
  return value >= 1 && value <= 256 ? value : null;
}

function parseSize(raw: string, unit: SizeUnit) {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  try {
    const bytes = bytesFromUnit(trimmed, unit, { round: true });
    return bytes > 0n ? bytes : null;
  } catch {
    return null;
  }
}

/** RAID 10 uses pairs. RAID 50 and 60 use the requested span, or the fewest equal spans that work. */
function groupSizeFor(level: RaidLevel, count: number, span: number | null) {
  if (level === "raid10") return 2;
  if (level !== "raid50" && level !== "raid60") return null;
  if (span !== null) return span;
  const minimum = level === "raid50" ? 3 : 4;
  for (let spans = 2; spans <= count / minimum; spans += 1) {
    if (count % spans === 0 && count / spans >= minimum) return count / spans;
  }
  return minimum;
}

function buildDrives(draft: Draft): { drives: StorageDrive[] } | { errors: Errors } {
  const errors: Errors = {};
  const sizes: bigint[] = [];
  if (draft.mode === "uniform") {
    const count = parseCount(draft.drives);
    const size = parseSize(draft.size, draft.unit);
    if (count === null) errors.drives = "Enter 1 to 256 drives.";
    if (size === null) errors.size = "Enter a drive size.";
    if (count !== null && size !== null) for (let i = 0; i < count; i += 1) sizes.push(size);
  } else {
    for (const row of draft.rows) {
      const count = parseCount(row.count);
      const size = parseSize(row.size, draft.unit);
      if (count === null || size === null) {
        errors.rows = "Every row needs a drive count and a size.";
        break;
      }
      for (let i = 0; i < count; i += 1) sizes.push(size);
    }
    if (!errors.rows && sizes.length > 256) errors.rows = "Use at most 256 drives.";
  }
  if (Object.keys(errors).length > 0) return { errors };
  return {
    drives: sizes.map((capacityBytes, index) => ({
      id: `drive-${index + 1}`,
      capacityBytes,
      role: "data" as const,
    })),
  };
}

function compute(draft: Draft): { shown: Shown } | { errors: Errors } {
  const errors: Errors = {};
  if (!draft.level) errors.level = "Choose a RAID level.";
  const span = draft.span.trim() ? parseCount(draft.span) : null;
  if (draft.span.trim() && span === null) errors.span = "Enter a whole number of drives.";
  const built = buildDrives(draft);
  if ("errors" in built) Object.assign(errors, built.errors);
  if (Object.keys(errors).length > 0 || !draft.level || "errors" in built) return { errors };

  const { drives } = built;
  const result = calculateRaidCapacity({
    level: draft.level,
    drives,
    groupSize: groupSizeFor(draft.level, drives.length, span),
  });
  if (!result.values) {
    const message = result.issues.map((issue) => issue.message).join(" ");
    return {
      errors: result.issues.some((issue) => issue.path === "groupSize")
        ? { span: message }
        : { drives: message },
    };
  }

  const levels = COMPARE_LEVELS.filter(
    (level) => level !== "raid1" || drives.length <= 3 || draft.level === "raid1",
  );
  if (!levels.includes(draft.level)) levels.push(draft.level);
  const compare: Compare[] = [];
  for (const level of levels) {
    const row = calculateRaidCapacity({
      level,
      drives,
      groupSize: groupSizeFor(level, drives.length, level === draft.level ? span : null),
    });
    if (!row.values) continue;
    const raw = row.values.rawCapacityBytes.value;
    const groups = row.values.groups;
    compare.push({
      level,
      name:
        level === "raid50" || level === "raid60"
          ? `${row.values.levelLabel} (${groups.length}×${groups[0]?.driveIds.length ?? 0})`
          : row.values.levelLabel,
      usable: row.values.usableCapacityBytes.value,
      efficiency: raw > 0n ? Number((row.values.usableCapacityBytes.value * 1000n) / raw) / 10 : 0,
      guaranteed: row.values.failureTolerance.guaranteedFailures,
      maximum: row.values.failureTolerance.maximumFailures,
      write: row.values.smallRandomWrite.operations,
    });
  }

  let largest = 0n;
  for (const drive of drives) if (drive.capacityBytes > largest) largest = drive.capacityBytes;
  return {
    shown: {
      values: result.values,
      compare,
      issues: result.issues.map((issue) => issue.message),
      bridge: {
        level: draft.level,
        drives: drives.length,
        sizeTb: formatBytes(largest, "TB", { maximumFractionDigits: 2 }).replace(" TB", ""),
      },
    },
  };
}

function show(bytes: bigint, unit: SizeUnit) {
  return formatBytes(bytes, unit, { maximumFractionDigits: 2 });
}

function survives(guaranteed: number, maximum: number) {
  return guaranteed === maximum ? String(guaranteed) : `${guaranteed}–${maximum}`;
}

function survivesTone(guaranteed: number): BadgeTone {
  return guaranteed === 0 ? "danger" : guaranteed === 1 ? "warning" : "success";
}

export function RaidCalculatorClient() {
  const [draft, setDraft] = useState<Draft>(EMPTY);
  const [display, setDisplay] = useState<SizeUnit>("TB");
  const [errors, setErrors] = useState<Errors>({});
  const [shown, setShown] = useState<Shown | null>(null);
  const [stale, setStale] = useState(false);
  const nextRow = useRef(3);

  const dirty =
    draft.level !== "" ||
    draft.drives.trim() !== "" ||
    draft.size.trim() !== "" ||
    draft.span.trim() !== "" ||
    draft.rows.some((row) => row.count.trim() !== "" || row.size.trim() !== "");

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

  // Bridge links (?level=raid6&drives=6&size=12) prefill and calculate once on load.
  useEffect(() => {
    const params = new URL(window.location.href).searchParams;
    const level = params.get("level");
    const drives = params.get("drives");
    const size = params.get("size");
    if (!isLevel(level) || !drives || !size) return;
    const unit: SizeUnit = params.get("unit") === "TiB" ? "TiB" : "TB";
    const next: Draft = { ...EMPTY, level, drives, size, unit, span: params.get("span") ?? "" };
    setDraft(next);
    const outcome = compute(next);
    if ("shown" in outcome) {
      setShown(outcome.shown);
      setStale(false);
    }
  }, []);

  function handleSubmit(event: FormEvent) {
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

  function pickLevel(level: RaidLevel) {
    const next = { ...draft, level, span: "" };
    setDraft(next);
    run(next);
  }

  const values = shown?.values;
  const raw = values?.rawCapacityBytes.value ?? 0n;
  const pct = (bytes: bigint) => (raw > 0n ? `${Number((bytes * 1000n) / raw) / 10}%` : "0%");
  const nested = draft.level === "raid50" || draft.level === "raid60";

  const segments: Segment[] = values
    ? [
        {
          label: "Usable",
          value: Number(values.usableCapacityBytes.value),
          tone: "data-1" as const,
        },
        {
          label: values.level === "raid1" || values.level === "raid10" ? "Mirror copies" : "Parity",
          value: Number(values.redundancyBytes.value),
          tone: "data-2" as const,
        },
        {
          label: "Mixed-size waste",
          value: Number(values.sizeMismatchBytes.value),
          tone: "data-4" as const,
        },
      ].filter((segment) => segment.value > 0)
    : [];

  return (
    <div className="grid gap-10 border-t border-line pt-7 @3xl:grid-cols-[18.5rem_minmax(0,1fr)] @3xl:gap-10">
      <form
        className="flex min-w-0 flex-col gap-4 @3xl:border-r @3xl:border-line @3xl:pr-8"
        noValidate
        onSubmit={handleSubmit}
      >
        <div className="flex flex-col gap-1.5">
          <ChoiceGroup
            choices={raidLevels.map((level) => ({
              value: level,
              label: raidLevelDetails[level].shortLabel,
            }))}
            label="RAID level"
            look="chips"
            onChange={(value) => {
              if (isLevel(value)) update({ level: value, span: "" });
            }}
            value={draft.level}
          />
          {errors.level ? <p className="text-xs text-danger">{errors.level}</p> : null}
        </div>

        <ChoiceGroup
          choices={[
            { value: "uniform", label: "Uniform" },
            { value: "mixed", label: "Mixed drives" },
          ]}
          hideLabel
          label="Drive sizes"
          look="segmented"
          onChange={(value) => {
            if (value === "uniform" || value === "mixed") update({ mode: value });
          }}
          value={draft.mode}
        />

        {draft.mode === "uniform" ? (
          <div className="grid grid-cols-[5.5rem_minmax(0,1fr)] gap-2.5">
            <NumberField
              error={errors.drives}
              inputMode="numeric"
              label="Drives"
              onChange={(event) => update({ drives: event.target.value })}
              placeholder="6"
              value={draft.drives}
            />
            <NumberField
              error={errors.size}
              label="Size"
              onChange={(event) => update({ size: event.target.value })}
              onUnitChange={(unit) => {
                if (unit === "TB" || unit === "TiB") update({ unit });
              }}
              placeholder="12"
              unitValue={draft.unit}
              units={UNITS}
              value={draft.size}
            />
          </div>
        ) : (
          <div className="flex flex-col gap-1.5">
            <RepeatableList
              addLabel="Add drives"
              itemKey={(row) => row.id}
              items={draft.rows}
              label="Drive groups"
              max={16}
              newItem={() => {
                const id = `row-${nextRow.current}`;
                nextRow.current += 1;
                return { id, count: "", size: "" };
              }}
              onChange={(rows) => update({ rows })}
              renderItem={(row, index, change) => (
                <div className="grid grid-cols-[4.5rem_minmax(0,1fr)] gap-2">
                  <NumberField
                    hideLabel={index > 0}
                    inputMode="numeric"
                    label="Count"
                    onChange={(event) => change({ ...row, count: event.target.value })}
                    placeholder="2"
                    value={row.count}
                  />
                  <NumberField
                    hideLabel={index > 0}
                    label={`Size (${draft.unit})`}
                    onChange={(event) => change({ ...row, size: event.target.value })}
                    placeholder={index === 0 ? "12" : "8"}
                    unit={draft.unit}
                    value={row.size}
                  />
                </div>
              )}
            />
            {errors.rows ? <p className="text-xs text-danger">{errors.rows}</p> : null}
            <ChoiceGroup
              choices={UNITS}
              className="mt-1"
              label="Entry unit"
              look="segmented"
              onChange={(value) => {
                if (value === "TB" || value === "TiB") update({ unit: value });
              }}
              value={draft.unit}
            />
          </div>
        )}

        {nested ? (
          <NumberField
            error={errors.span}
            hint="Leave empty to pick equal spans."
            inputMode="numeric"
            label="Drives per span"
            onChange={(event) => update({ span: event.target.value })}
            placeholder="Auto"
            value={draft.span}
          />
        ) : null}

        <ChoiceGroup
          choices={UNITS}
          label="Display unit"
          look="segmented"
          onChange={(value) => {
            if (value === "TB" || value === "TiB") setDisplay(value);
          }}
          value={display}
        />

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

      <section aria-label="RAID capacity result" className="min-w-0">
        {stale ? (
          <StatusMessage className="mb-4" tone="neutral">
            Inputs changed. Click Calculate to update.
          </StatusMessage>
        ) : null}

        {!shown || !values ? (
          <div className="py-6 @3xl:py-12">
            <EmptyState
              action={
                <Button onClick={tryPreset} size="sm" variant="secondary">
                  Try RAID 6 with 6 × 12 TB
                </Button>
              }
              description="Usable space, parity cost, drive-failure tolerance and write penalty, plus every RAID level your drives can run side by side."
              title="Pick a RAID level and your drives"
            />
          </div>
        ) : (
          <div className={cx("flex flex-col gap-5 transition-opacity", stale && "opacity-60")}>
            <Stats
              items={[
                {
                  label: "Usable",
                  value: (
                    <span className="text-accent-text">
                      {show(values.usableCapacityBytes.value, display)}
                    </span>
                  ),
                  note: show(values.usableCapacityBytes.value, display === "TB" ? "TiB" : "TB"),
                },
                {
                  label:
                    values.level === "raid1" || values.level === "raid10" ? "Mirrors" : "Parity",
                  value: show(values.redundancyBytes.value, display),
                  note: pct(values.redundancyBytes.value),
                },
                {
                  label: "Survives",
                  value: (
                    <span
                      className={
                        values.failureTolerance.guaranteedFailures === 0
                          ? "text-danger"
                          : values.failureTolerance.guaranteedFailures === 1
                            ? "text-warning"
                            : "text-success"
                      }
                    >
                      {values.failureTolerance.guaranteedFailures === 1
                        ? "1 drive"
                        : `${values.failureTolerance.guaranteedFailures} drives`}
                    </span>
                  ),
                  note:
                    values.failureTolerance.maximumFailures >
                    values.failureTolerance.guaranteedFailures
                      ? `Up to ${values.failureTolerance.maximumFailures} if spread out`
                      : undefined,
                },
                {
                  label: "Write penalty",
                  value: (
                    <span className="font-mono">{values.smallRandomWrite.operations}× IOPS</span>
                  ),
                  note: "Small random writes",
                },
              ]}
            />

            <SplitBar
              format={(value) => show(BigInt(Math.round(value)), display)}
              label={`${show(raw, display)} raw across ${values.driveCount} drives`}
              segments={segments}
            />

            {shown.issues.length > 0 ? (
              <StatusMessage tone="warning">{shown.issues.join(" ")}</StatusMessage>
            ) : null}

            <DataTable
              columns={[
                {
                  key: "name",
                  label: "Level",
                  value: (row: Compare) => row.name,
                  render: (row: Compare) => {
                    const active = row.level === values.level;
                    return (
                      <button
                        aria-pressed={active}
                        className={cx(
                          "cursor-pointer text-left font-medium underline-offset-4 hover:underline",
                          active ? "text-accent-text" : "text-fg",
                        )}
                        onClick={() => pickLevel(row.level)}
                        type="button"
                      >
                        {row.name}
                      </button>
                    );
                  },
                },
                {
                  key: "usable",
                  label: "Usable",
                  type: "number",
                  value: (row: Compare) => Number(row.usable),
                  render: (row: Compare) => (
                    <span className={cx(row.level === values.level && "text-accent-text")}>
                      {show(row.usable, display)}
                    </span>
                  ),
                },
                {
                  key: "efficiency",
                  label: "Eff.",
                  type: "number",
                  value: (row: Compare) => row.efficiency,
                  render: (row: Compare) => `${row.efficiency}%`,
                },
                {
                  key: "survives",
                  label: "Survives",
                  render: (row: Compare) => (
                    <StatusDot tone={survivesTone(row.guaranteed)}>
                      {survives(row.guaranteed, row.maximum)}
                    </StatusDot>
                  ),
                },
                {
                  key: "write",
                  label: "Write",
                  type: "number",
                  value: (row: Compare) => row.write,
                  render: (row: Compare) => `${row.write}×`,
                },
              ]}
              label="RAID levels these drives can run"
              rowKey="level"
              rows={shown.compare}
            />

            <div className="flex flex-wrap items-center justify-between gap-2 text-[0.8125rem]">
              <span className="text-faint">
                {show(raw, display)} raw · {show(values.sizeMismatchBytes.value, display)}{" "}
                mixed-size waste
              </span>
              {(values.level === "raid5" ||
                values.level === "raid6" ||
                values.level === "raid10" ||
                (values.level === "raid1" && values.driveCount === 2)) &&
              values.driveCount <= 20 ? (
                <Link
                  className="text-muted underline decoration-line-strong underline-offset-4 hover:text-fg"
                  href={`/rebuild-calculator?level=${shown.bridge.level}&drives=${shown.bridge.drives}&size=${shown.bridge.sizeTb}`}
                >
                  Check rebuild time →
                </Link>
              ) : null}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
