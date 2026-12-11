"use client";

import { type FormEvent, useEffect, useState } from "react";
import { BlueprintFrame } from "@/components/ui/blueprint";
import { Button } from "@/components/ui/button";
import { ChoiceGroup } from "@/components/ui/choices";
import { DataTable } from "@/components/ui/data-table";
import { EmptyState } from "@/components/ui/empty-state";
import { NumberField } from "@/components/ui/number-field";
import { Stats, StatusDot } from "@/components/ui/results";
import { Select } from "@/components/ui/select";
import { StatusMessage } from "@/components/ui/status-message";
import { cx } from "@/components/ui/styles";
import {
  calculateZfsPadding,
  formatZfsPaddingBytes,
  formatZfsPaddingMultiplier,
  formatZfsPaddingPercentage,
  type ZfsPaddingAshift,
  type ZfsPaddingLevel,
  type ZfsPaddingValues,
  type ZfsPaddingWorkload,
  zfsPaddingLevels,
} from "@/lib/storage/zfs-padding";
import { calculateRaidzAllocation } from "@/lib/storage/zfs-raidz-allocation";

type Draft = {
  level: ZfsPaddingLevel | "";
  width: string;
  ashift: ZfsPaddingAshift;
  workload: ZfsPaddingWorkload;
  block: string;
};

type Errors = Partial<Record<"level" | "width" | "block", string>>;

type Row = {
  key: string;
  blockSizeBytes: bigint;
  data: bigint;
  parity: bigint;
  pad: bigint;
  physicalBytes: bigint;
  efficiencyBasisPoints: bigint;
  multiplierMillionths: bigint;
  selected: boolean;
};

type Shown = { values: ZfsPaddingValues; rows: Row[] };

const KiB = 1024n;
const MiB = 1024n * KiB;
const ZVOL_MAX = 128n * KiB;
const FS_MAX = 16n * MiB;

function blockOptions(workload: ZfsPaddingWorkload) {
  const options: { value: string; label: string }[] = [];
  const max = workload === "zvol" ? ZVOL_MAX : FS_MAX;
  for (let bytes = 512n; bytes <= max; bytes *= 2n) {
    options.push({ value: bytes.toString(), label: formatZfsPaddingBytes(bytes) });
  }
  return options;
}

const EMPTY: Draft = {
  level: "",
  width: "",
  ashift: 12,
  workload: "filesystem",
  block: (128n * KiB).toString(),
};

const PRESET: Draft = {
  level: "raidz2",
  width: "6",
  ashift: 12,
  workload: "zvol",
  block: (8n * KiB).toString(),
};

const LEVEL_LABEL: Record<ZfsPaddingLevel, string> = {
  raidz1: "Z1",
  raidz2: "Z2",
  raidz3: "Z3",
};

/** Most chips drawn per sector kind. A 1 MiB block has 256 data sectors; we draw a sample and count the rest. */
const CHIP_CAP: Record<"d" | "p" | "x", number> = { d: 24, p: 12, x: 12 };

function isLevel(value: unknown): value is ZfsPaddingLevel {
  return typeof value === "string" && (zfsPaddingLevels as readonly string[]).includes(value);
}

/** Accepts 16K, 16KiB, 1M, 1MiB, 512B or plain bytes. */
function blockFromParam(raw: string | null) {
  if (!raw) return null;
  const match = /^(\d+)\s*(b|k|kib|m|mib)?$/i.exec(raw.trim());
  if (!match) return null;
  const unit = (match[2] ?? "").toLowerCase();
  const bytes = BigInt(match[1]) * (unit.startsWith("m") ? MiB : unit.startsWith("k") ? KiB : 1n);
  return bytes.toString();
}

function compute(draft: Draft): { shown: Shown } | { errors: Errors } {
  const errors: Errors = {};
  if (!draft.level) errors.level = "Choose a RAIDZ level.";
  const widthText = draft.width.trim();
  const width = /^\d+$/.test(widthText) ? Number(widthText) : Number.NaN;
  if (!Number.isFinite(width)) errors.width = "Enter the number of disks.";
  if (Object.keys(errors).length > 0 || !draft.level) return { errors };

  const result = calculateZfsPadding({
    level: draft.level,
    width,
    workload: draft.workload,
    blockSizeBytes: BigInt(draft.block),
    ashift: draft.ashift,
  });
  if (!result.values) {
    const next: Errors = {};
    for (const issue of result.issues) {
      if (issue.path === "width") next.width = issue.message;
      else next.block = issue.message;
    }
    return { errors: next };
  }

  const { values } = result;
  const rows = values.comparisons.map((row) => {
    const allocation = calculateRaidzAllocation({
      logicalBytes: row.blockSizeBytes,
      sectorBytes: values.sectorBytes,
      width: values.width,
      parity: values.parity,
    });
    return {
      key: row.blockSizeBytes.toString(),
      blockSizeBytes: row.blockSizeBytes,
      data: allocation.logicalSectors,
      parity: allocation.paritySectors,
      pad: allocation.paddingSectors,
      physicalBytes: row.physicalBytes,
      efficiencyBasisPoints: row.efficiencyBasisPoints,
      multiplierMillionths: (row.physicalBytes * 1_000_000n) / row.blockSizeBytes,
      selected: row.selected,
    };
  });
  return { shown: { values, rows } };
}

function multiplier(millionths: bigint) {
  return formatZfsPaddingMultiplier(millionths).replace(/x$/, "×");
}

function Sectors({ kind, count }: { kind: "d" | "p" | "x"; count: bigint }) {
  const cap = CHIP_CAP[kind];
  const drawn = count > BigInt(cap) ? cap : Number(count);
  const rest = count - BigInt(drawn);
  const tone =
    kind === "d"
      ? "border-accent-text/40 bg-accent-text/10 text-accent-text"
      : kind === "p"
        ? "border-line-strong bg-surface-2 text-muted"
        : "border-danger/40 bg-danger/10 text-danger";
  const chip = cx(
    "inline-flex h-7 min-w-9 items-center justify-center rounded-sm border px-1.5 font-mono text-[0.6875rem]",
    tone,
  );
  return (
    <>
      {Array.from({ length: drawn }, (_, index) => (
        <span className={chip} key={`${kind}-${index}`}>
          {kind === "x" ? "PAD" : `${kind.toUpperCase()}${index + 1}`}
        </span>
      ))}
      {rest > 0n ? (
        <span className={cx(chip, "border-dashed")} key={`${kind}-rest`}>
          +{rest.toString()}
        </span>
      ) : null}
    </>
  );
}

export function ZfsPaddingCalculatorClient() {
  const [draft, setDraft] = useState<Draft>(EMPTY);
  const [errors, setErrors] = useState<Errors>({});
  const [shown, setShown] = useState<Shown | null>(null);
  const [stale, setStale] = useState(false);

  const dirty = draft.level !== "" || draft.width.trim() !== "";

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

  // Bridge links (?level=raidz2&width=6&workload=zvol&block=16KiB) prefill and calculate on load.
  useEffect(() => {
    const params = new URL(window.location.href).searchParams;
    const level = params.get("level");
    const width = params.get("width");
    if (!isLevel(level) || !width) return;
    const workload: ZfsPaddingWorkload = params.get("workload") === "zvol" ? "zvol" : "filesystem";
    const ashiftParam = Number(params.get("ashift"));
    const ashift: ZfsPaddingAshift =
      ashiftParam === 9 || ashiftParam === 13 || ashiftParam === 14 ? ashiftParam : 12;
    const block =
      blockFromParam(params.get("block")) ??
      (workload === "zvol" ? 16n * KiB : 128n * KiB).toString();
    const next: Draft = {
      level,
      width,
      ashift,
      workload,
      block: blockOptions(workload).some((option) => option.value === block) ? block : EMPTY.block,
    };
    setDraft(next);
    const outcome = compute(next);
    if ("shown" in outcome) setShown(outcome.shown);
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

  const values = shown?.values;
  const maxEfficiency = values
    ? `${(((values.width - values.parity) / values.width) * 100).toFixed(1)}%`
    : "";
  const effTone = values
    ? values.paddingSectors === 0n
      ? "text-success"
      : values.allocationMultiplierMillionths >= 2_500_000n
        ? "text-danger"
        : "text-warning"
    : "";
  const zeroPad =
    values && shown
      ? (shown.rows.find((row) => row.pad === 0n && row.blockSizeBytes > values.blockSizeBytes) ??
        shown.rows.find((row) => row.pad === 0n && row.blockSizeBytes >= values.sectorBytes))
      : undefined;
  const property = values?.workload === "zvol" ? "volblocksize" : "recordsize";

  return (
    <div className="grid gap-10 border-t border-line pt-7 @3xl:grid-cols-[18.5rem_minmax(0,1fr)] @3xl:gap-10">
      <form
        className="flex min-w-0 flex-col gap-4 @3xl:border-r @3xl:border-line @3xl:pr-8"
        noValidate
        onSubmit={handleSubmit}
      >
        <div className="flex flex-col gap-1.5">
          <ChoiceGroup
            choices={zfsPaddingLevels.map((level) => ({ value: level, label: LEVEL_LABEL[level] }))}
            label="RAIDZ level"
            look="segmented"
            onChange={(value) => {
              if (isLevel(value)) update({ level: value });
            }}
            value={draft.level}
          />
          {errors.level ? <p className="text-xs text-danger">{errors.level}</p> : null}
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <NumberField
            error={errors.width}
            inputMode="numeric"
            label="Width"
            onChange={(event) => update({ width: event.target.value })}
            placeholder="6"
            unit="disks"
            value={draft.width}
          />
          <Select
            label="ashift"
            onChange={(value) => {
              const next = Number(value);
              if (next === 9 || next === 12 || next === 13 || next === 14) update({ ashift: next });
            }}
            options={[
              { value: "9", label: "9 (512 B)" },
              { value: "12", label: "12 (4K)" },
              { value: "13", label: "13 (8K)" },
              { value: "14", label: "14 (16K)" },
            ]}
            value={String(draft.ashift)}
          />
        </div>

        <ChoiceGroup
          choices={[
            { value: "filesystem", label: "Filesystem" },
            { value: "zvol", label: "zvol" },
          ]}
          label="Workload"
          look="segmented"
          onChange={(value) => {
            if (value !== "filesystem" && value !== "zvol") return;
            update({
              workload: value,
              block: (value === "zvol" ? 16n * KiB : 128n * KiB).toString(),
            });
          }}
          value={draft.workload}
        />

        <Select
          error={errors.block}
          label={draft.workload === "zvol" ? "volblocksize" : "recordsize"}
          onChange={(value) => {
            if (value) update({ block: value });
          }}
          options={blockOptions(draft.workload)}
          value={draft.block}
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

      <section aria-label="RAIDZ padding result" className="min-w-0">
        {stale ? (
          <StatusMessage className="mb-4" tone="neutral">
            Settings changed. Click Calculate to update.
          </StatusMessage>
        ) : null}

        {!shown || !values ? (
          <div className="py-6 @3xl:py-12">
            <EmptyState
              action={
                <Button onClick={tryPreset} size="sm" variant="secondary">
                  Try RAIDZ2, 6 disks, 8 KiB zvol
                </Button>
              }
              description="See every data, parity and padding sector one block takes on disk, and the smallest block size that wastes nothing."
              title="Pick a RAIDZ layout and block size"
            />
          </div>
        ) : (
          <div className={cx("flex flex-col gap-5 transition-opacity", stale && "opacity-60")}>
            <Stats
              items={[
                {
                  label: "Efficiency",
                  value: (
                    <span className={effTone}>
                      {formatZfsPaddingPercentage(values.efficiencyBasisPoints)}
                    </span>
                  ),
                  note: `Max ${maxEfficiency}`,
                },
                {
                  label: "Physical / block",
                  value: (
                    <span className="font-mono">{formatZfsPaddingBytes(values.physicalBytes)}</span>
                  ),
                  note: `For ${formatZfsPaddingBytes(values.blockSizeBytes)} data`,
                },
                {
                  label: "Multiplier",
                  value: (
                    <span className={effTone}>
                      {multiplier(values.allocationMultiplierMillionths)}
                    </span>
                  ),
                },
                {
                  label: "Padding",
                  value: (
                    <span className={values.paddingSectors === 0n ? "text-success" : "text-danger"}>
                      {values.paddingSectors === 1n
                        ? "1 sector"
                        : `${values.paddingSectors.toString()} sectors`}
                    </span>
                  ),
                  note: formatZfsPaddingBytes(values.paddingBytes),
                },
              ]}
            />

            <BlueprintFrame
              actions={
                <span className="font-mono text-xs text-faint">
                  p+1 alignment (multiple of {values.parity + 1})
                </span>
              }
              note={
                values.logicalSectors > BigInt(CHIP_CAP.d) ||
                values.paritySectors > BigInt(CHIP_CAP.p)
                  ? `Showing a sample. ${values.logicalSectors} data, ${values.paritySectors} parity and ${values.paddingSectors} padding sectors in total.`
                  : undefined
              }
              title={`1 block on disk (${values.allocatedSectors} × ${formatZfsPaddingBytes(values.sectorBytes)} sectors)`}
            >
              <div
                aria-label={`${values.logicalSectors} data sectors, ${values.paritySectors} parity sectors, ${values.paddingSectors} padding sectors.`}
                className="flex flex-wrap gap-1.5"
                role="img"
              >
                <Sectors count={values.logicalSectors} kind="d" />
                <Sectors count={values.paritySectors} kind="p" />
                <Sectors count={values.paddingSectors} kind="x" />
              </div>
            </BlueprintFrame>

            <DataTable
              columns={[
                {
                  key: "block",
                  label: "Block size",
                  value: (row: Row) => Number(row.blockSizeBytes),
                  render: (row: Row) => (
                    <span
                      className={cx(
                        "font-mono",
                        row.selected ? "font-medium text-accent-text" : "text-fg",
                      )}
                    >
                      {formatZfsPaddingBytes(row.blockSizeBytes)}
                    </span>
                  ),
                },
                {
                  key: "data",
                  label: "Data",
                  type: "number",
                  value: (row: Row) => Number(row.data),
                },
                {
                  key: "parity",
                  label: "Parity",
                  type: "number",
                  value: (row: Row) => Number(row.parity),
                },
                {
                  key: "pad",
                  label: "Pad",
                  type: "number",
                  value: (row: Row) => Number(row.pad),
                  render: (row: Row) => (
                    <span className={row.pad > 0n ? "text-danger" : undefined}>
                      {row.pad.toString()}
                    </span>
                  ),
                },
                {
                  key: "physical",
                  label: "Physical",
                  type: "number",
                  value: (row: Row) => Number(row.physicalBytes),
                  render: (row: Row) => formatZfsPaddingBytes(row.physicalBytes),
                },
                {
                  key: "efficiency",
                  label: "Eff.",
                  type: "number",
                  value: (row: Row) => Number(row.efficiencyBasisPoints),
                  render: (row: Row) => formatZfsPaddingPercentage(row.efficiencyBasisPoints),
                },
                {
                  key: "status",
                  label: "Status",
                  render: (row: Row) =>
                    row.pad === 0n ? (
                      <StatusDot tone="success">Zero pad</StatusDot>
                    ) : (
                      <StatusDot
                        tone={row.multiplierMillionths >= 2_500_000n ? "danger" : "warning"}
                      >
                        {multiplier(row.multiplierMillionths)}
                      </StatusDot>
                    ),
                },
              ]}
              label={`Nearby ${property} sizes on this layout`}
              rowKey="key"
              rows={shown.rows}
            />

            <p className="text-[0.8125rem] text-faint">
              {values.paddingSectors === 0n
                ? `No padding at this ${property}. Parity is the only overhead.`
                : zeroPad
                  ? `${formatZfsPaddingBytes(zeroPad.blockSizeBytes)} is the smallest nearby ${property} with zero padding (${formatZfsPaddingPercentage(zeroPad.efficiencyBasisPoints)} efficiency).`
                  : `None of the nearby sizes avoid padding on this width.`}
            </p>
          </div>
        )}
      </section>
    </div>
  );
}
