"use client";

import { type FormEvent, useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { DataTable } from "@/components/ui/data-table";
import { Disclosure } from "@/components/ui/disclosure";
import { EmptyState } from "@/components/ui/empty-state";
import { type Segment, SplitBar } from "@/components/ui/meter";
import { NumberField } from "@/components/ui/number-field";
import { Stats } from "@/components/ui/results";
import { Select } from "@/components/ui/select";
import { StatusMessage } from "@/components/ui/status-message";
import { cx } from "@/components/ui/styles";
import { bytesFromUnit, formatBytes } from "@/lib/storage/bytes";
import {
  calculateRaidzExpansion,
  formatRaidzExpansionBytes,
  type RaidzExpansionAshift,
  type RaidzExpansionInput,
  type RaidzExpansionLevel,
  type RaidzExpansionStep,
  type RaidzExpansionValues,
  raidzExpansionLevels,
} from "@/lib/storage/zfs-expansion";

type SizeUnit = "TB" | "TiB";

type Draft = {
  level: RaidzExpansionLevel | "";
  width: string;
  add: string;
  size: string;
  unit: SizeUnit;
  stored: string;
  ashift: RaidzExpansionAshift;
  block: string;
};

type Errors = Partial<Record<"level" | "width" | "add" | "size" | "stored", string>>;

type Row = { key: string; step: string; point: RaidzExpansionStep; gain: bigint | null };

const KiB = 1024n;
const BLOCKS = [
  { value: "16K", label: "16 KiB", bytes: 16n * KiB },
  { value: "32K", label: "32 KiB", bytes: 32n * KiB },
  { value: "64K", label: "64 KiB", bytes: 64n * KiB },
  { value: "128K", label: "128 KiB", bytes: 128n * KiB },
  { value: "256K", label: "256 KiB", bytes: 256n * KiB },
  { value: "512K", label: "512 KiB", bytes: 512n * KiB },
  { value: "1M", label: "1 MiB", bytes: 1024n * KiB },
];

const UNITS = [
  { value: "TB", label: "TB" },
  { value: "TiB", label: "TiB" },
];

const LEVEL_LABEL: Record<RaidzExpansionLevel, string> = {
  raidz1: "RAIDZ1",
  raidz2: "RAIDZ2",
  raidz3: "RAIDZ3",
};

const EMPTY: Draft = {
  level: "",
  width: "",
  add: "",
  size: "",
  unit: "TB",
  stored: "",
  ashift: 12,
  block: "128K",
};

const PRESET: Draft = { ...EMPTY, level: "raidz1", width: "4", add: "2", size: "12", stored: "24" };

function isLevel(value: unknown): value is RaidzExpansionLevel {
  return typeof value === "string" && (raidzExpansionLevels as readonly string[]).includes(value);
}

function parseWhole(raw: string, min: number, max: number) {
  const trimmed = raw.trim();
  if (!/^\d+$/.test(trimmed)) return null;
  const value = Number(trimmed);
  return value >= min && value <= max ? value : null;
}

function parseSize(raw: string, unit: SizeUnit) {
  try {
    return bytesFromUnit(raw.trim(), unit, { round: true });
  } catch {
    return null;
  }
}

function compute(draft: Draft): { values: RaidzExpansionValues } | { errors: Errors } {
  const errors: Errors = {};
  if (!draft.level) errors.level = "Choose a RAIDZ level.";
  const parity = draft.level === "raidz3" ? 3 : draft.level === "raidz2" ? 2 : 1;
  const width = parseWhole(draft.width, parity + 1, 63);
  if (width === null) errors.width = `Use ${parity + 1} to 63 disks.`;
  const add = parseWhole(draft.add, 1, 64);
  if (add === null) errors.add = "Add 1 or more disks.";
  else if (width !== null && width + add > 64) errors.add = "A vdev stops at 64 disks.";
  const size = draft.size.trim() ? parseSize(draft.size, draft.unit) : null;
  if (size === null || size <= 0n) errors.size = "Enter a drive size.";
  const stored = draft.stored.trim() ? parseSize(draft.stored, draft.unit) : 0n;
  if (stored === null) errors.stored = "Enter a number, or leave empty.";
  const block = BLOCKS.find((option) => option.value === draft.block)?.bytes ?? 128n * KiB;
  if (
    Object.keys(errors).length > 0 ||
    !draft.level ||
    width === null ||
    add === null ||
    size === null ||
    stored === null
  ) {
    return { errors };
  }

  const input: RaidzExpansionInput = {
    level: draft.level,
    currentWidth: width,
    finalWidth: width + add,
    memberBytes: size,
    addedDiskBytes: size,
    allocatedBytes: stored,
    workload: "filesystem",
    blockSizeBytes: block,
    ashift: draft.ashift,
  };
  const result = calculateRaidzExpansion(input);
  if (!result.values) {
    const next: Errors = {};
    for (const issue of result.issues) {
      if (issue.path === "allocatedBytes") next.stored = "More than this vdev can hold.";
      else if (issue.path === "currentWidth") next.width = issue.message;
      else if (issue.path === "finalWidth") next.add = issue.message;
      else next.size = issue.message;
    }
    return { errors: next };
  }
  return { values: result.values };
}

function show(bytes: bigint) {
  return formatRaidzExpansionBytes(bytes, "TiB");
}

export function RaidzExpansionPlannerClient() {
  const [draft, setDraft] = useState<Draft>(EMPTY);
  const [errors, setErrors] = useState<Errors>({});
  const [shown, setShown] = useState<RaidzExpansionValues | null>(null);
  const [stale, setStale] = useState(false);

  const dirty =
    draft.level !== "" ||
    draft.width.trim() !== "" ||
    draft.add.trim() !== "" ||
    draft.size.trim() !== "" ||
    draft.stored.trim() !== "";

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
    setShown(outcome.values);
    setStale(false);
  }

  // Shared links (?level=raidz1&width=4&add=2&size=12) prefill and plan once on load.
  useEffect(() => {
    const params = new URL(window.location.href).searchParams;
    const level = params.get("level");
    const width = params.get("width");
    const add = params.get("add");
    const size = params.get("size");
    if (!isLevel(level) || !width || !add || !size) return;
    const next: Draft = {
      ...EMPTY,
      level,
      width,
      add,
      size,
      stored: params.get("stored") ?? "",
      unit: params.get("unit") === "TiB" ? "TiB" : "TB",
    };
    setDraft(next);
    const outcome = compute(next);
    if ("values" in outcome) setShown(outcome.values);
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

  const values = shown;
  const final = values?.final;
  const dataColumns = (width: number) => `${width - (values?.parity ?? 0)}:${values?.parity ?? 0}`;

  const segments: Segment[] =
    values && final
      ? [
          {
            label: `Old ${dataColumns(values.currentWidth)} data`,
            value: Number(values.oldLogicalBytes),
            tone: "data-3" as const,
          },
          {
            label: `New ${dataColumns(values.finalWidth)} free`,
            value: Number(final.newWritableLogicalBytes),
            tone: "data-1" as const,
          },
          { label: "Rewrite gap", value: Number(final.geometryGapBytes), tone: "data-4" as const },
        ].filter((segment) => segment.value > 0)
      : [];

  const rows: Row[] = values
    ? [values.current, ...values.steps].map((step, index) => ({
        key: `width-${step.width}`,
        step: index === 0 ? "Start" : index === 1 ? "+1 disk" : `+${index} disks`,
        point: step,
        gain: index === 0 ? null : step.immediateGainBytes,
      }))
    : [];

  return (
    <div className="grid gap-10 border-t border-line pt-7 @3xl:grid-cols-[18.5rem_minmax(0,1fr)] @3xl:gap-10">
      <form
        className="flex min-w-0 flex-col gap-4 @3xl:border-r @3xl:border-line @3xl:pr-8"
        noValidate
        onSubmit={handleSubmit}
      >
        <Select
          error={errors.level}
          label="Level"
          onChange={(value) => {
            if (isLevel(value)) update({ level: value });
          }}
          options={raidzExpansionLevels.map((level) => ({
            value: level,
            label: LEVEL_LABEL[level],
          }))}
          placeholder="Choose level"
          value={draft.level || null}
        />

        <div className="grid grid-cols-2 gap-2.5">
          <NumberField
            error={errors.width}
            inputMode="numeric"
            label="Current wide"
            onChange={(event) => update({ width: event.target.value })}
            placeholder="4"
            unit="disks"
            value={draft.width}
          />
          <NumberField
            error={errors.add}
            inputMode="numeric"
            label="Add disks"
            onChange={(event) => update({ add: event.target.value })}
            placeholder="2"
            value={draft.add}
          />
        </div>

        <NumberField
          error={errors.size}
          label="Drive size"
          onChange={(event) => update({ size: event.target.value })}
          onUnitChange={(unit) => {
            if (unit === "TB" || unit === "TiB") update({ unit });
          }}
          placeholder="12"
          unitValue={draft.unit}
          units={UNITS}
          value={draft.size}
        />

        <NumberField
          error={errors.stored}
          hint="ALLOC from zpool list. Includes parity."
          label={
            <>
              Allocated now <span className="font-normal text-faint">optional</span>
            </>
          }
          onChange={(event) => update({ stored: event.target.value })}
          placeholder="0"
          unit={draft.unit}
          value={draft.stored}
        />

        <Disclosure
          title={`ashift (${draft.ashift}) & recordsize (${BLOCKS.find((b) => b.value === draft.block)?.label ?? "128 KiB"})`}
        >
          <div className="grid grid-cols-2 gap-2.5">
            <Select
              label="ashift"
              onChange={(value) => {
                const next = Number(value);
                if (next === 9 || next === 12 || next === 13 || next === 14)
                  update({ ashift: next });
              }}
              options={[
                { value: "9", label: "9 (512 B)" },
                { value: "12", label: "12 (4K)" },
                { value: "13", label: "13 (8K)" },
                { value: "14", label: "14 (16K)" },
              ]}
              value={String(draft.ashift)}
            />
            <Select
              label="recordsize"
              onChange={(value) => {
                if (value) update({ block: value });
              }}
              options={BLOCKS.map(({ value, label }) => ({ value, label }))}
              value={draft.block}
            />
          </div>
        </Disclosure>

        <div className="flex items-center gap-2 pt-1">
          <Button className="flex-1" type="submit" variant="primary">
            Plan expansion
          </Button>
          {dirty || shown ? (
            <Button onClick={reset} size="md" type="button" variant="ghost">
              Reset
            </Button>
          ) : null}
        </div>
      </form>

      <section aria-label="RAIDZ expansion plan" className="min-w-0">
        {stale ? (
          <StatusMessage className="mb-4" tone="neutral">
            Inputs changed. Click Plan expansion to update.
          </StatusMessage>
        ) : null}

        {!values || !final ? (
          <div className="py-6 @3xl:py-12">
            <EmptyState
              action={
                <Button onClick={tryPreset} size="sm" variant="secondary">
                  Try 4-wide RAIDZ1 + 2 × 12 TB
                </Button>
              }
              description="Space right after each added disk, after a full rewrite, and the gap old blocks leave behind."
              title="Describe the vdev you want to grow"
            />
          </div>
        ) : (
          <div className={cx("flex flex-col gap-5 transition-opacity", stale && "opacity-60")}>
            <Stats
              items={[
                {
                  label: `Before (${values.currentWidth}w)`,
                  value: show(values.current.immediateLogicalBytes),
                  note: formatBytes(values.current.immediateLogicalBytes, "TB", {
                    maximumFractionDigits: 2,
                  }),
                },
                {
                  label: `Immediate (${values.finalWidth}w)`,
                  value: (
                    <span className="text-accent-text">{show(final.immediateLogicalBytes)}</span>
                  ),
                  note: `+${show(final.immediateLogicalBytes - values.current.immediateLogicalBytes)}`,
                },
                {
                  label: "After rewrite",
                  value: <span className="text-success">{show(final.nativeLogicalBytes)}</span>,
                  note: "Same as a fresh vdev",
                },
                {
                  label: "Geometry gap",
                  value: (
                    <span className={final.geometryGapBytes > 0n ? "text-warning" : undefined}>
                      {show(final.geometryGapBytes)}
                    </span>
                  ),
                  note: "Freed by rewriting",
                },
              ]}
            />

            <SplitBar
              format={(value) => show(BigInt(Math.round(value)))}
              label={`${values.finalWidth}-wide vdev (old ${dataColumns(values.currentWidth)} blocks vs new ${dataColumns(values.finalWidth)} space)`}
              segments={segments}
            />

            <DataTable
              columns={[
                {
                  key: "step",
                  label: "Step",
                  render: (row: Row) => (
                    <span
                      className={cx(
                        "font-medium",
                        row.point.width === values.finalWidth ? "text-accent-text" : "text-fg",
                      )}
                    >
                      {row.step}
                    </span>
                  ),
                },
                {
                  key: "width",
                  label: "Width",
                  render: (row: Row) => <span className="font-mono">{row.point.width}-wide</span>,
                },
                {
                  key: "immediate",
                  label: "Immediate",
                  type: "number",
                  value: (row: Row) => Number(row.point.immediateLogicalBytes),
                  render: (row: Row) => show(row.point.immediateLogicalBytes),
                },
                {
                  key: "gain",
                  label: "Gain",
                  type: "number",
                  value: (row: Row) => Number(row.gain ?? 0n),
                  render: (row: Row) =>
                    row.gain === null ? (
                      <span className="text-faint">—</span>
                    ) : (
                      <span className="text-success">+{show(row.gain)}</span>
                    ),
                },
                {
                  key: "native",
                  label: "Native",
                  type: "number",
                  value: (row: Row) => Number(row.point.nativeLogicalBytes),
                  render: (row: Row) => show(row.point.nativeLogicalBytes),
                },
                {
                  key: "gap",
                  label: "Gap",
                  type: "number",
                  value: (row: Row) => Number(row.point.geometryGapBytes),
                  render: (row: Row) => (
                    <span
                      className={
                        row.point.width === values.finalWidth && row.point.geometryGapBytes > 0n
                          ? "text-warning"
                          : undefined
                      }
                    >
                      {show(row.point.geometryGapBytes)}
                    </span>
                  ),
                },
              ]}
              label="Space after each added disk"
              rowKey="key"
              rows={rows}
            />

            <p className="text-[0.8125rem] text-faint">
              Needs OpenZFS 2.3 or newer. Disks are added one at a time with{" "}
              <code className="font-mono">zpool attach</code>, and the vdev stays{" "}
              {LEVEL_LABEL[values.level]}.
            </p>
          </div>
        )}
      </section>
    </div>
  );
}
