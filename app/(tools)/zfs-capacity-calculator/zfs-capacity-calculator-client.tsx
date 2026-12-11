"use client";

import Link from "next/link";
import { type FormEvent, useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { ChoiceGroup } from "@/components/ui/choices";
import { CodeBlock } from "@/components/ui/code-block";
import { Disclosure } from "@/components/ui/disclosure";
import { EmptyState } from "@/components/ui/empty-state";
import { type Segment, SplitBar } from "@/components/ui/meter";
import { NumberField } from "@/components/ui/number-field";
import { RepeatableList } from "@/components/ui/repeatable-list";
import { DetailList, PrimaryResult } from "@/components/ui/results";
import { Select } from "@/components/ui/select";
import { StatusMessage } from "@/components/ui/status-message";
import { cx } from "@/components/ui/styles";
import { bytesFromUnit, formatBytes } from "@/lib/storage/bytes";
import type { StorageDrive } from "@/lib/storage/types";
import {
  calculateZfsPoolCapacity,
  type ZfsAuxiliaryGroupInput,
  type ZfsAuxiliaryRole,
  type ZfsCalculationValues,
  type ZfsCalculatorInput,
  type ZfsDataVdevType,
  type ZfsWorkload,
  zfsDataVdevTypes,
} from "@/lib/storage/zfs";

type SizeUnit = "TB" | "TiB";
type Ashift = 9 | 12 | 13 | 14;
type VdevRow = { id: string; type: ZfsDataVdevType | ""; drives: string; size: string };
type AuxRow = { id: string; role: ZfsAuxiliaryRole; drives: string; size: string };

type Draft = {
  vdevs: VdevRow[];
  unit: SizeUnit;
  workload: ZfsWorkload;
  block: string;
  ashift: Ashift;
  aux: AuxRow[];
  headroom: string;
  compression: string;
};

type Errors = Partial<Record<"vdevs" | "aux" | "headroom" | "compression", string>>;

type Shown = {
  values: ZfsCalculationValues;
  padding: { level: ZfsDataVdevType; width: number } | null;
};

const KiB = 1024n;
const BLOCKS: { value: string; label: string; bytes: bigint }[] = [
  { value: "4K", label: "4 KiB", bytes: 4n * KiB },
  { value: "8K", label: "8 KiB", bytes: 8n * KiB },
  { value: "16K", label: "16 KiB", bytes: 16n * KiB },
  { value: "32K", label: "32 KiB", bytes: 32n * KiB },
  { value: "64K", label: "64 KiB", bytes: 64n * KiB },
  { value: "128K", label: "128 KiB", bytes: 128n * KiB },
  { value: "256K", label: "256 KiB", bytes: 256n * KiB },
  { value: "512K", label: "512 KiB", bytes: 512n * KiB },
  { value: "1M", label: "1 MiB", bytes: 1024n * KiB },
  { value: "2M", label: "2 MiB", bytes: 2048n * KiB },
  { value: "4M", label: "4 MiB", bytes: 4096n * KiB },
  { value: "8M", label: "8 MiB", bytes: 8192n * KiB },
  { value: "16M", label: "16 MiB", bytes: 16384n * KiB },
];
const ZVOL_MAX = 128n * KiB;

const LAYOUT_LABEL: Record<ZfsDataVdevType, string> = {
  mirror: "Mirror",
  raidz1: "RAIDZ1",
  raidz2: "RAIDZ2",
  raidz3: "RAIDZ3",
};
const ROLE_LABEL: Record<ZfsAuxiliaryRole, string> = {
  special: "Special",
  slog: "SLOG",
  l2arc: "L2ARC",
  spare: "Spare",
};
const UNITS = [
  { value: "TB", label: "TB" },
  { value: "TiB", label: "TiB" },
];

const EMPTY: Draft = {
  vdevs: [{ id: "vdev-1", type: "", drives: "", size: "" }],
  unit: "TB",
  workload: "filesystem",
  block: "128K",
  ashift: 12,
  aux: [],
  headroom: "20",
  compression: "",
};

const PRESET: Draft = {
  ...EMPTY,
  vdevs: [{ id: "vdev-1", type: "raidz2", drives: "6", size: "16" }],
};

function isLayout(value: unknown): value is ZfsDataVdevType {
  return typeof value === "string" && (zfsDataVdevTypes as readonly string[]).includes(value);
}

function blockBytes(value: string) {
  return BLOCKS.find((block) => block.value === value)?.bytes ?? null;
}

function blockLabel(bytes: bigint) {
  return BLOCKS.find((block) => block.bytes === bytes)?.label ?? `${bytes} B`;
}

/** Accepts 16K, 16KiB, 128k, 1M, 1MiB or plain bytes. */
function blockFromParam(raw: string | null) {
  if (!raw) return null;
  const match = /^(\d+)\s*(k|kib|m|mib)?$/i.exec(raw.trim());
  if (!match) return null;
  const unit = (match[2] ?? "").toLowerCase();
  const bytes =
    BigInt(match[1]) * (unit.startsWith("m") ? 1024n * KiB : unit.startsWith("k") ? KiB : 1n);
  return BLOCKS.find((block) => block.bytes === bytes)?.value ?? null;
}

function parseCount(raw: string) {
  const trimmed = raw.trim();
  if (!/^\d+$/.test(trimmed)) return null;
  const value = Number(trimmed);
  return value >= 1 && value <= 64 ? value : null;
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

function minimumFor(type: ZfsDataVdevType) {
  return type === "raidz2" ? 3 : type === "raidz3" ? 4 : 2;
}

function compute(draft: Draft): { shown: Shown } | { errors: Errors } {
  const errors: Errors = {};
  const dataVdevs: ZfsCalculatorInput["dataVdevs"][number][] = [];
  draft.vdevs.forEach((row, index) => {
    if (errors.vdevs) return;
    const count = parseCount(row.drives);
    const size = parseSize(row.size, draft.unit);
    if (!row.type || count === null || size === null) {
      errors.vdevs = "Every vdev needs a layout, a drive count and a size.";
      return;
    }
    if (count < minimumFor(row.type)) {
      errors.vdevs = `${LAYOUT_LABEL[row.type]} needs at least ${minimumFor(row.type)} drives.`;
      return;
    }
    const id = `vdev-${index + 1}`;
    const drives: StorageDrive[] = Array.from({ length: count }, (_, driveIndex) => ({
      id: `${id}-d${driveIndex + 1}`,
      capacityBytes: size,
      role: "data",
      groupId: id,
    }));
    dataVdevs.push({ id, type: row.type, drives });
  });

  const auxiliaryGroups: ZfsAuxiliaryGroupInput[] = [];
  draft.aux.forEach((row, index) => {
    if (errors.aux) return;
    const count = parseCount(row.drives);
    const size = parseSize(row.size, draft.unit);
    if (count === null || size === null) {
      errors.aux = "Every aux device needs a drive count and a size.";
      return;
    }
    if (row.role === "special" && count < 2) {
      errors.aux = "A special vdev must be a mirror of 2 or more drives.";
      return;
    }
    const drive = (groupId: string, driveIndex: number): StorageDrive => ({
      id: `${groupId}-d${driveIndex + 1}`,
      capacityBytes: size,
      role: row.role,
      groupId,
    });
    if (row.role === "spare" || row.role === "l2arc") {
      // Spares and cache devices are always added one drive at a time.
      for (let driveIndex = 0; driveIndex < count; driveIndex += 1) {
        const groupId = `aux-${index + 1}-${driveIndex + 1}`;
        auxiliaryGroups.push({
          id: groupId,
          role: row.role,
          layout: "single",
          drives: [drive(groupId, 0)],
        });
      }
      return;
    }
    const groupId = `aux-${index + 1}`;
    auxiliaryGroups.push({
      id: groupId,
      role: row.role,
      layout: count >= 2 ? "mirror" : "single",
      drives: Array.from({ length: count }, (_, driveIndex) => drive(groupId, driveIndex)),
    });
  });

  const headroomText = draft.headroom.trim() || "0";
  const headroom = Number(headroomText);
  if (!/^\d+(\.\d+)?$/.test(headroomText) || headroom > 50) {
    errors.headroom = "Use 0 to 50%.";
  }
  let compressionRatio: ZfsCalculatorInput["compressionRatio"] = null;
  if (draft.compression.trim()) {
    const ratio = Number(draft.compression.trim().replace(/x$/i, ""));
    if (!Number.isFinite(ratio) || ratio < 1 || ratio > 10) {
      errors.compression = "Use a ratio from 1.00 to 10.";
    } else {
      compressionRatio = { numerator: Math.round(ratio * 100), denominator: 100 };
    }
  }
  const block = blockBytes(draft.block);
  if (Object.keys(errors).length > 0 || block === null) return { errors };

  const result = calculateZfsPoolCapacity({
    dataVdevs,
    auxiliaryGroups,
    workload: draft.workload,
    blockSizeBytes: block,
    ashift: draft.ashift,
    slopShift: 5,
    reserveBasisPoints: Math.round(headroom * 100),
    compressionRatio,
  });
  if (!result.values) {
    return { errors: { vdevs: result.issues.map((issue) => issue.message).join(" ") } };
  }
  const raidz = dataVdevs.find((vdev) => vdev.type !== "mirror");
  return {
    shown: {
      values: result.values,
      padding: raidz ? { level: raidz.type, width: raidz.drives.length } : null,
    },
  };
}

function show(bytes: bigint, unit: SizeUnit) {
  return formatBytes(bytes, unit, { maximumFractionDigits: 2 });
}

function percent(part: bigint, whole: bigint) {
  return whole > 0n ? `${Number((part * 1000n) / whole) / 10}%` : "0%";
}

export function ZfsCapacityCalculatorClient() {
  const [draft, setDraft] = useState<Draft>(EMPTY);
  const [display, setDisplay] = useState<SizeUnit>("TiB");
  const [errors, setErrors] = useState<Errors>({});
  const [shown, setShown] = useState<Shown | null>(null);
  const [stale, setStale] = useState(false);
  const nextVdev = useRef(2);
  const nextAux = useRef(1);

  const dirty =
    draft.vdevs.length > 1 ||
    draft.vdevs.some((row) => row.type !== "" || row.drives.trim() || row.size.trim()) ||
    draft.aux.length > 0 ||
    draft.compression.trim() !== "";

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

  // Bridge links (?layout=raidz2&drives=6&size=16) prefill and calculate once on load.
  useEffect(() => {
    const params = new URL(window.location.href).searchParams;
    const layout = params.get("layout");
    const drives = params.get("drives");
    const size = params.get("size");
    if (!isLayout(layout) || !drives || !size) return;
    const workload: ZfsWorkload = params.get("workload") === "zvol" ? "zvol" : "filesystem";
    const block = blockFromParam(params.get("block")) ?? (workload === "zvol" ? "16K" : "128K");
    const next: Draft = {
      ...EMPTY,
      vdevs: [{ id: "vdev-1", type: layout, drives, size }],
      unit: params.get("unit") === "TiB" ? "TiB" : "TB",
      workload,
      block,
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

  const blockOptions = BLOCKS.filter(
    (block) => draft.workload === "filesystem" || block.bytes <= ZVOL_MAX,
  ).map(({ value, label }) => ({ value, label }));

  const values = shown?.values;
  const raw = values?.rawDataCapacityBytes.value ?? 0n;
  const overhead = values
    ? values.slopBytes.value +
      values.losses.raidzPaddingBytes +
      values.losses.sectorRoundingBytes +
      values.losses.tailBytes +
      values.losses.alignmentBytes
    : 0n;
  const allMirrors = values?.dataVdevs.every((vdev) => vdev.type === "mirror") ?? false;
  const minTolerance = values ? Math.min(...values.dataVdevs.map((v) => v.failureTolerance)) : 0;
  const safeShare = 100 - (values?.reserveBasisPoints ?? 0) / 100;

  const segments: Segment[] = values
    ? [
        {
          label: "Safe usable",
          value: Number(values.planningTargetBytes.value),
          tone: "data-1" as const,
        },
        {
          label: `${(values.reserveBasisPoints / 100).toString()}% reserve`,
          value: Number(values.planningReserveBytes.value),
          tone: "data-7" as const,
        },
        {
          label: allMirrors ? "Mirror copies" : "Parity",
          value: Number(values.losses.redundancyBytes),
          tone: "data-2" as const,
        },
        { label: "Slop & pad", value: Number(overhead), tone: "data-4" as const },
        {
          label: "Mixed-size waste",
          value: Number(values.losses.mixedSizeBytes),
          tone: "data-5" as const,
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
          <RepeatableList
            addLabel="Add vdev"
            itemKey={(row) => row.id}
            items={draft.vdevs}
            label="Data vdevs"
            max={16}
            newItem={() => {
              const id = `vdev-${nextVdev.current}`;
              nextVdev.current += 1;
              const last = draft.vdevs.at(-1);
              return {
                id,
                type: last?.type ?? "",
                drives: last?.drives ?? "",
                size: last?.size ?? "",
              };
            }}
            onChange={(vdevs) => update({ vdevs })}
            renderItem={(row, index, change) => (
              <div className="flex flex-col gap-2">
                <Select
                  label={`Vdev ${index + 1} layout`}
                  onChange={(value) => {
                    if (isLayout(value)) change({ ...row, type: value });
                  }}
                  options={zfsDataVdevTypes.map((type) => ({
                    value: type,
                    label: LAYOUT_LABEL[type],
                  }))}
                  placeholder="Choose layout"
                  value={row.type || null}
                />
                <div className="grid grid-cols-[4.5rem_minmax(0,1fr)] gap-2">
                  <NumberField
                    inputMode="numeric"
                    label="Drives"
                    onChange={(event) => change({ ...row, drives: event.target.value })}
                    placeholder="6"
                    value={row.drives}
                  />
                  <NumberField
                    label="Size"
                    onChange={(event) => change({ ...row, size: event.target.value })}
                    onUnitChange={(unit) => {
                      if (unit === "TB" || unit === "TiB") update({ unit });
                    }}
                    placeholder="16"
                    unitValue={draft.unit}
                    units={UNITS}
                    value={row.size}
                  />
                </div>
              </div>
            )}
          />
          {errors.vdevs ? <p className="text-xs text-danger">{errors.vdevs}</p> : null}
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <Select
            label="Workload"
            onChange={(value) => {
              if (value !== "filesystem" && value !== "zvol") return;
              update({ workload: value, block: value === "zvol" ? "16K" : "128K" });
            }}
            options={[
              { value: "filesystem", label: "Filesystem" },
              { value: "zvol", label: "zvol" },
            ]}
            value={draft.workload}
          />
          <Select
            label={draft.workload === "zvol" ? "volblocksize" : "Recordsize"}
            onChange={(value) => {
              if (value) update({ block: value });
            }}
            options={blockOptions}
            value={draft.block}
          />
        </div>

        <Disclosure title="Aux vdevs, ashift & compression">
          <div className="flex flex-col gap-3.5">
            <div className="flex flex-col gap-1.5">
              <span className="text-[0.8125rem] font-medium text-fg">Aux devices</span>
              <RepeatableList
                addLabel="Add aux device"
                itemKey={(row) => row.id}
                items={draft.aux}
                label="Auxiliary devices"
                max={8}
                min={0}
                newItem={() => {
                  const id = `aux-${nextAux.current}`;
                  nextAux.current += 1;
                  const row: AuxRow = { id, role: "special", drives: "2", size: "" };
                  return row;
                }}
                onChange={(aux) => update({ aux })}
                renderItem={(row, _index, change) => (
                  <div className="grid grid-cols-[minmax(0,1fr)_3.5rem_minmax(0,1fr)] gap-2">
                    <Select
                      label="Role"
                      onChange={(value) => {
                        if (
                          value === "special" ||
                          value === "slog" ||
                          value === "l2arc" ||
                          value === "spare"
                        )
                          change({ ...row, role: value });
                      }}
                      options={(["special", "slog", "l2arc", "spare"] as const).map((role) => ({
                        value: role,
                        label: ROLE_LABEL[role],
                      }))}
                      value={row.role}
                    />
                    <NumberField
                      inputMode="numeric"
                      label="Qty"
                      onChange={(event) => change({ ...row, drives: event.target.value })}
                      value={row.drives}
                    />
                    <NumberField
                      label="Size"
                      onChange={(event) => change({ ...row, size: event.target.value })}
                      placeholder="1"
                      unit={draft.unit}
                      value={row.size}
                    />
                  </div>
                )}
              />
              {errors.aux ? <p className="text-xs text-danger">{errors.aux}</p> : null}
            </div>
            <Select
              label="ashift"
              onChange={(value) => {
                const next = Number(value);
                if (next === 9 || next === 12 || next === 13 || next === 14)
                  update({ ashift: next });
              }}
              options={[
                { value: "9", label: "9 (512 B)" },
                { value: "12", label: "12 (4 KiB)" },
                { value: "13", label: "13 (8 KiB)" },
                { value: "14", label: "14 (16 KiB)" },
              ]}
              value={String(draft.ashift)}
            />
            <div className="grid grid-cols-2 gap-2.5">
              <NumberField
                error={errors.headroom}
                label="Headroom"
                onChange={(event) => update({ headroom: event.target.value })}
                placeholder="20"
                unit="%"
                value={draft.headroom}
              />
              <NumberField
                error={errors.compression}
                label="Compression"
                onChange={(event) => update({ compression: event.target.value })}
                placeholder="1.0"
                unit="×"
                value={draft.compression}
              />
            </div>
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

      <section aria-label="ZFS pool capacity" className="min-w-0">
        {stale ? (
          <StatusMessage className="mb-4" tone="neutral">
            Pool changed. Click Calculate to update.
          </StatusMessage>
        ) : null}

        {!shown || !values ? (
          <div className="py-6 @3xl:py-12">
            <EmptyState
              action={
                <Button onClick={tryPreset} size="sm" variant="secondary">
                  Try RAIDZ2 with 6 × 16 TB
                </Button>
              }
              description="Real OpenZFS usable space after parity, RAIDZ padding, slop and fill headroom, with every lost byte itemised."
              title="Add your data vdevs"
            />
          </div>
        ) : (
          <div className={cx("flex flex-col gap-6 transition-opacity", stale && "opacity-60")}>
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div className="flex flex-wrap items-end gap-x-8 gap-y-4">
                <PrimaryResult
                  label={`${safeShare}% safe usable`}
                  tone="accent"
                  value={show(values.planningTargetBytes.value, display)}
                />
                <div className="flex flex-col gap-1 pb-1">
                  <span className="text-xs text-muted">100% usable</span>
                  <span className="tabular font-display text-lg font-semibold">
                    {show(values.estimatedWritableBytes.value, display)}
                  </span>
                </div>
                <div className="flex flex-col gap-1 pb-1">
                  <span className="text-xs text-muted">Survives</span>
                  <span className="tabular font-display text-lg font-semibold">
                    {minTolerance === 1 ? "1 drive" : `${minTolerance} drives`}
                    {values.dataVdevs.length > 1 ? (
                      <span className="text-xs font-normal text-faint"> / vdev</span>
                    ) : null}
                  </span>
                </div>
              </div>
              <ChoiceGroup
                choices={[
                  { value: "TiB", label: "TiB" },
                  { value: "TB", label: "TB" },
                ]}
                hideLabel
                label="Display unit"
                look="segmented"
                onChange={(value) => {
                  if (value === "TB" || value === "TiB") setDisplay(value);
                }}
                value={display}
              />
            </div>

            <SplitBar
              format={(value) => show(BigInt(Math.round(value)), display)}
              label={`${show(raw, "TB")} (${show(raw, "TiB")}) raw data capacity`}
              segments={segments}
            />

            <DetailList
              inline
              items={[
                {
                  label: "Raw installed",
                  value: `${show(raw, display)} (${show(raw, display === "TiB" ? "TB" : "TiB")})`,
                },
                {
                  label: allMirrors
                    ? "Mirror copies"
                    : `${[...new Set(values.dataVdevs.map((vdev) => vdev.label))].join(" + ")} parity`,
                  value: `−${show(values.losses.redundancyBytes, display)}`,
                },
                {
                  label: "Slop + RAIDZ padding",
                  value: `−${show(overhead, display)} (ashift=${values.ashift}, ${blockLabel(values.blockSizeBytes)})`,
                },
                ...(values.losses.mixedSizeBytes > 0n
                  ? [
                      {
                        label: "Mixed-size waste",
                        value: `−${show(values.losses.mixedSizeBytes, display)}`,
                      },
                    ]
                  : []),
                {
                  label: `${values.reserveBasisPoints / 100}% headroom`,
                  value: `−${show(values.planningReserveBytes.value, display)}`,
                },
                {
                  label: "Net efficiency",
                  value: `${percent(values.estimatedWritableBytes.value, raw)} max · ${percent(values.planningTargetBytes.value, raw)} safe`,
                },
                ...(values.conditionalLogicalBytes
                  ? [
                      {
                        label: "With compression",
                        value: `~${show(values.conditionalLogicalBytes.value, display)} of data`,
                      },
                    ]
                  : []),
                ...(values.roleInventory.length > 0
                  ? [
                      {
                        label: "Aux devices",
                        value: `${values.roleInventory
                          .map((row) => `${row.driveCount}× ${ROLE_LABEL[row.role]}`)
                          .join(", ")} (not in capacity)`,
                      },
                    ]
                  : []),
              ]}
              mono
            />

            <Disclosure title="Dry-run zpool create">
              <CodeBlock code={values.command} language="bash" wrap />
            </Disclosure>

            {shown.padding ? (
              <div className="flex flex-wrap items-center justify-between gap-2 text-[0.8125rem]">
                <span className="text-faint">
                  {values.workload === "zvol"
                    ? "Check how this zvol block size pads on RAIDZ."
                    : "Check how small blocks or zvols pad on this vdev."}
                </span>
                <Link
                  className="text-muted underline decoration-line-strong underline-offset-4 hover:text-fg"
                  href={`/zfs-padding-calculator?level=${shown.padding.level}&width=${shown.padding.width}&workload=${values.workload}&block=${blockLabel(values.blockSizeBytes).replace(" ", "")}&ashift=${values.ashift}`}
                >
                  ZFS Padding Calculator →
                </Link>
              </div>
            ) : null}
          </div>
        )}
      </section>
    </div>
  );
}
