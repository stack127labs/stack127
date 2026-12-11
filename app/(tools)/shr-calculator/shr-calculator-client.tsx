"use client";

import { type FormEvent, useEffect, useState } from "react";
import { BlueprintFrame } from "@/components/ui/blueprint";
import { Button } from "@/components/ui/button";
import { ChoiceGroup } from "@/components/ui/choices";
import { DataTable } from "@/components/ui/data-table";
import { EmptyState } from "@/components/ui/empty-state";
import { SplitBar } from "@/components/ui/meter";
import { NumberField } from "@/components/ui/number-field";
import { RepeatableList } from "@/components/ui/repeatable-list";
import { Stats } from "@/components/ui/results";
import { StatusMessage } from "@/components/ui/status-message";
import { cx } from "@/components/ui/styles";
import {
  calculateShrCapacity,
  formatCapacity,
  MAX_SHR_DRIVES,
  parseCapacity,
  type ShrMode,
  type ShrTier,
  type ShrValues,
} from "@/lib/storage/shr";

type DisplayUnit = "TB" | "TiB";
type Bay = { id: string; size: string };

type Swap = { bayIndex: number; from: string; to: string; gainBytes: bigint };

type Shown =
  | { kind: "error"; message: string }
  | { kind: "result"; mode: ShrMode; sizes: string[]; values: ShrValues; swap: Swap | null };

const QUICK_SIZES = ["4", "8", "12", "16"];
const SAMPLE_SIZES = ["4", "8", "8", "16"];

let nextBayId = 0;
const newBay = (size = ""): Bay => {
  nextBayId += 1;
  return { id: `bay-${nextBayId}`, size };
};

/** Math.max/min don't take bigint. */
function bigMax(a: bigint, b: bigint) {
  if (a > b) return a;
  return b;
}

function bigMin(a: bigint, b: bigint) {
  if (a < b) return a;
  return b;
}

function fmt(bytes: bigint, unit: DisplayUnit) {
  return `${formatCapacity(bytes, unit)} ${unit}`;
}

function toUnitNumber(bytes: bigint, unit: DisplayUnit) {
  return Number(bytes) / (unit === "TB" ? 1e12 : 1_099_511_627_776);
}

function layoutFor(mode: ShrMode, active: number) {
  const parity = mode === "shr1" ? 1 : 2;
  if (active <= parity) return "Unprotected";
  if (mode === "shr1") return active === 2 ? "RAID 1" : "RAID 5";
  return active === 3 ? "3-way mirror" : "RAID 6";
}

function runShr(mode: ShrMode, sizes: string[]): Shown {
  if (sizes.length === 0) return { kind: "error", message: "Add at least one drive." };
  const drives: { id: string; capacityBytes: bigint }[] = [];
  for (const [index, size] of sizes.entries()) {
    try {
      drives.push({ id: `drive-${index + 1}`, capacityBytes: parseCapacity(size, "TB") });
    } catch (error) {
      const reason = error instanceof Error ? error.message : "Enter a capacity.";
      return { kind: "error", message: `Bay ${index + 1}: ${reason}` };
    }
  }
  const result = calculateShrCapacity({ mode, drives });
  if (result.status !== "valid" || !result.values) {
    return {
      kind: "error",
      message: result.issues.map((issue) => issue.message).join(" ") || "Check the drives.",
    };
  }

  // Swap-Next: replace the smallest bay with the largest size and see what it unlocks.
  let swap: Swap | null = null;
  let smallest = 0;
  let largest = 0;
  drives.forEach((drive, index) => {
    if (drive.capacityBytes < drives[smallest].capacityBytes) smallest = index;
    if (drive.capacityBytes > drives[largest].capacityBytes) largest = index;
  });
  if (drives[smallest].capacityBytes < drives[largest].capacityBytes) {
    const swapped = drives.map((drive, index) =>
      index === smallest ? { ...drive, capacityBytes: drives[largest].capacityBytes } : drive,
    );
    const next = calculateShrCapacity({ mode, drives: swapped });
    if (next.status === "valid" && next.values) {
      const gain =
        next.values.estimatedPoolCapacityBytes - result.values.estimatedPoolCapacityBytes;
      if (gain > 0n) {
        swap = {
          bayIndex: smallest,
          from: sizes[smallest],
          to: sizes[largest],
          gainBytes: gain,
        };
      }
    }
  }
  return { kind: "result", mode, sizes, values: result.values, swap };
}

/** Highest slice boundary that still sits inside a protected RAID group. */
function protectedCeiling(tiers: readonly ShrTier[]) {
  return tiers.reduce((top, tier) => (tier.dataBytes > 0n ? tier.endBytes : top), 0n);
}

function BayDiagram({
  sizes,
  values,
  unit,
}: {
  sizes: string[];
  values: ShrValues;
  unit: DisplayUnit;
}) {
  const bytes = sizes.map((size) => parseCapacity(size, "TB"));
  const max = bytes.reduce(bigMax, 0n);
  const ceiling = protectedCeiling(values.tiers);
  return (
    <BlueprintFrame
      note="Each column is one bay, drawn to scale. The faded top is stranded: no other drive is big enough to pair with it."
      title="Bay layout"
    >
      <ol
        className="grid gap-2.5"
        style={{ gridTemplateColumns: `repeat(${Math.min(bytes.length, 8)}, minmax(0, 1fr))` }}
      >
        {bytes.map((capacity, index) => {
          const inArray = bigMin(capacity, ceiling);
          const stranded = capacity - inArray;
          const inPct = max > 0n ? (Number(inArray) / Number(max)) * 100 : 0;
          const strandedPct = max > 0n ? (Number(stranded) / Number(max)) * 100 : 0;
          return (
            <li className="flex min-w-0 flex-col gap-1.5" key={index}>
              <span className="sr-only">
                Bay {index + 1}: {fmt(capacity, unit)}, {fmt(inArray, unit)} in RAID slices
                {stranded > 0n ? `, ${fmt(stranded, unit)} stranded` : ""}.
              </span>
              <span
                aria-hidden
                className="flex h-21 flex-col-reverse gap-px overflow-hidden rounded-sm bg-surface-2"
              >
                <span
                  className="block"
                  style={{ height: `${inPct}%`, background: "var(--data-1)" }}
                />
                {stranded > 0n ? (
                  <span
                    className="block opacity-70"
                    style={{ height: `${strandedPct}%`, background: "var(--data-5)" }}
                  />
                ) : null}
              </span>
              <span
                aria-hidden
                className="flex justify-between gap-1 font-mono text-[0.6875rem] text-muted"
              >
                <span>B{index + 1}</span>
                <span className="font-medium text-fg">{formatCapacity(capacity, unit, 1)}</span>
              </span>
            </li>
          );
        })}
      </ol>
    </BlueprintFrame>
  );
}

export function ShrCalculatorClient() {
  const [mode, setMode] = useState<ShrMode>("shr1");
  const [unit, setUnit] = useState<DisplayUnit>("TB");
  const [bays, setBays] = useState<Bay[]>([]);
  const [shown, setShown] = useState<Shown | null>(null);
  const [stale, setStale] = useState(false);

  const dirty = bays.length > 0 || mode !== "shr1";

  function calculate(nextMode = mode, nextBays = bays) {
    setShown(
      runShr(
        nextMode,
        nextBays.map((bay) => bay.size.trim()),
      ),
    );
    setStale(false);
  }

  // Optional prefill, e.g. /shr-calculator?mode=shr1&drives=4,8,8,16 (TB), so other tools can link in.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const drivesParam = params.get("drives");
    if (!drivesParam) return;
    const sizes = drivesParam
      .split(",")
      .map((size) => size.trim())
      .filter((size) => /^\d+(?:\.\d{1,3})?$/.test(size))
      .slice(0, MAX_SHR_DRIVES);
    if (sizes.length === 0) return;
    const modeParam = params.get("mode");
    const nextMode: ShrMode = modeParam === "shr2" ? "shr2" : "shr1";
    const unitParam = params.get("unit");
    if (unitParam === "TiB") setUnit("TiB");
    const nextBays = sizes.map((size) => newBay(size));
    setMode(nextMode);
    setBays(nextBays);
    calculate(nextMode, nextBays);
  }, []);

  function changeBays(next: Bay[]) {
    setBays(next);
    if (shown) setStale(true);
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    calculate();
  }

  function trySample() {
    const nextBays = SAMPLE_SIZES.map((size) => newBay(size));
    setMode("shr1");
    setBays(nextBays);
    calculate("shr1", nextBays);
  }

  function simulateSwap(swap: Swap) {
    const nextBays = bays.map((bay, index) =>
      index === swap.bayIndex ? { ...bay, size: swap.to } : bay,
    );
    setBays(nextBays);
    calculate(mode, nextBays);
  }

  function reset() {
    setMode("shr1");
    setBays([]);
    setShown(null);
    setStale(false);
  }

  const rawText = (() => {
    let total = 0;
    for (const bay of bays) {
      const value = Number(bay.size);
      if (Number.isFinite(value) && value > 0) total += value;
    }
    return total > 0 ? ` · ${Math.round(total * 100) / 100} TB raw` : "";
  })();

  return (
    <div className="grid gap-10 border-t border-line pt-7 @3xl:grid-cols-[18.5rem_minmax(0,1fr)] @3xl:gap-10">
      <form
        className="flex min-w-0 flex-col gap-4 @3xl:border-r @3xl:border-line @3xl:pr-8"
        noValidate
        onSubmit={handleSubmit}
      >
        <ChoiceGroup
          choices={[
            { value: "shr1", label: "SHR-1" },
            { value: "shr2", label: "SHR-2" },
          ]}
          label="Protection"
          look="segmented"
          onChange={(value) => {
            if (value === "shr1" || value === "shr2") {
              setMode(value);
              if (shown) setStale(true);
            }
          }}
          value={mode}
        />

        <div className="flex flex-col gap-2">
          <span className="text-sm font-medium text-fg">Quick add</span>
          <div className="flex flex-wrap gap-1.5">
            {QUICK_SIZES.map((size) => (
              <button
                className="cursor-pointer rounded-full border border-line-strong px-2.5 py-1 font-mono text-xs text-muted transition-colors hover:text-fg disabled:cursor-not-allowed disabled:opacity-50"
                disabled={bays.length >= MAX_SHR_DRIVES}
                key={size}
                onClick={() => changeBays([...bays, newBay(size)])}
                type="button"
              >
                + {size} TB
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <span className="text-sm font-medium text-fg">
            Bays ({bays.length}
            {rawText})
          </span>
          <RepeatableList
            addLabel="Add bay"
            itemKey={(bay) => bay.id}
            items={bays}
            label="Drive bays"
            max={MAX_SHR_DRIVES}
            min={0}
            newItem={() => newBay()}
            onChange={changeBays}
            renderItem={(bay, index, update) => (
              <NumberField
                label={`Bay ${index + 1}`}
                onChange={(event) => update({ ...bay, size: event.target.value })}
                placeholder="8"
                unit="TB"
                value={bay.size}
              />
            )}
          />
        </div>

        <ChoiceGroup
          choices={[
            { value: "TB", label: "TB" },
            { value: "TiB", label: "TiB" },
          ]}
          label="Display unit"
          look="segmented"
          onChange={(value) => {
            if (value === "TB" || value === "TiB") setUnit(value);
          }}
          value={unit}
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

      <section aria-label="SHR capacity result" className="min-w-0">
        {stale ? (
          <StatusMessage className="mb-4" tone="neutral">
            Drives changed. Click Calculate to update.
          </StatusMessage>
        ) : null}

        {!shown ? (
          <div className="py-6 @3xl:py-12">
            <EmptyState
              action={
                <Button onClick={trySample} size="sm" variant="secondary">
                  Try 4 + 8 + 8 + 16 TB in SHR-1
                </Button>
              }
              description="Shows usable space, parity, stranded space, and the exact RAID slices Synology builds from mixed drives."
              title="Add drives to size an SHR pool"
            />
          </div>
        ) : shown.kind === "error" ? (
          <StatusMessage tone="danger">{shown.message}</StatusMessage>
        ) : (
          <ShrResult onSwap={simulateSwap} shown={shown} stale={stale} unit={unit} />
        )}
      </section>
    </div>
  );
}

function ShrResult({
  shown,
  unit,
  stale,
  onSwap,
}: {
  shown: Extract<Shown, { kind: "result" }>;
  unit: DisplayUnit;
  stale: boolean;
  onSwap: (swap: Swap) => void;
}) {
  const { values, swap, sizes } = shown;
  const otherUnit: DisplayUnit = unit === "TB" ? "TiB" : "TB";
  const ceiling = protectedCeiling(values.tiers);
  const strandedBays = sizes
    .map((size, index) => ({ index, bytes: parseCapacity(size, "TB") }))
    .filter((bay) => bay.bytes > ceiling)
    .map((bay) => `Bay ${bay.index + 1}`);

  return (
    <div className={cx("flex flex-col gap-5 transition-opacity", stale && "opacity-60")}>
      <Stats
        items={[
          {
            label: "Usable",
            value: (
              <span className="text-accent-text">
                {fmt(values.estimatedPoolCapacityBytes, unit)}
              </span>
            ),
            note: fmt(values.estimatedPoolCapacityBytes, otherUnit),
          },
          {
            label: "Protection",
            value: fmt(values.protectionBytes, unit),
            note: `${values.parityDrives}-drive fault`,
          },
          {
            label: "Unused",
            value: (
              <span className={values.unusedBytes > 0n ? "text-warning" : undefined}>
                {fmt(values.unusedBytes, unit)}
              </span>
            ),
            note:
              strandedBays.length > 0 ? `${strandedBays.join(", ")} stranded` : "Nothing stranded",
          },
          {
            label: "DSM reserve",
            value: `${(values.systemReserveBytes / 1_000_000_000n).toString()} GB`,
            note: `10 GB × ${values.driveCount}`,
          },
        ]}
        minWidth="8rem"
      />

      {values.warnings.length > 0 ? (
        <StatusMessage tone="warning">{values.warnings.join(" ")}</StatusMessage>
      ) : null}

      <SplitBar
        format={(value) => `${Math.round(value * 100) / 100} ${unit}`}
        label={`${fmt(values.rawCapacityBytes, unit)} raw across ${values.driveCount} drives`}
        segments={[
          {
            label: "Usable",
            value: toUnitNumber(values.estimatedPoolCapacityBytes, unit),
            tone: "data-1",
          },
          { label: "Parity", value: toUnitNumber(values.protectionBytes, unit), tone: "data-2" },
          { label: "Unused", value: toUnitNumber(values.unusedBytes, unit), tone: "data-5" },
        ]}
      />

      <BayDiagram sizes={sizes} unit={unit} values={values} />

      {swap ? (
        <div className="flex flex-wrap items-center justify-between gap-3 border-y border-line py-3 text-sm">
          <span className="text-muted">
            Swap{" "}
            <strong className="font-medium text-fg">
              Bay {swap.bayIndex + 1} ({swap.from} TB → {swap.to} TB)
            </strong>
          </span>
          <span className="flex items-center gap-3">
            <strong className="tabular font-mono font-medium text-fg">
              +{fmt(swap.gainBytes, unit)} usable
            </strong>
            <Button onClick={() => onSwap(swap)} size="sm" type="button" variant="secondary">
              Simulate
            </Button>
          </span>
        </div>
      ) : null}

      <DataTable
        columns={[
          {
            key: "slice",
            label: "Slice",
            render: (tier: ShrTier) => (
              <span className="font-mono text-xs">
                {formatCapacity(tier.startBytes, unit)} – {fmt(tier.endBytes, unit)}
              </span>
            ),
          },
          {
            key: "drives",
            label: "Drives",
            render: (tier: ShrTier) => (
              <span className="text-sm">
                {tier.activeDrives}{" "}
                <span className="text-muted">({layoutFor(values.mode, tier.activeDrives)})</span>
              </span>
            ),
          },
          {
            key: "data",
            label: "Data",
            type: "number",
            value: (tier: ShrTier) => Number(tier.dataBytes),
            render: (tier: ShrTier) => fmt(tier.dataBytes, unit),
          },
          {
            key: "parity",
            label: "Parity",
            type: "number",
            value: (tier: ShrTier) => Number(tier.protectionBytes),
            render: (tier: ShrTier) => fmt(tier.protectionBytes, unit),
          },
          {
            key: "unused",
            label: "Unused",
            type: "number",
            value: (tier: ShrTier) => Number(tier.unusedBytes),
            render: (tier: ShrTier) => (
              <span className={tier.unusedBytes > 0n ? "text-warning" : undefined}>
                {fmt(tier.unusedBytes, unit)}
              </span>
            ),
          },
        ]}
        label="SHR RAID slices"
        rowKey={(tier: ShrTier) => `slice-${tier.startBytes}-${tier.endBytes}`}
        rows={[...values.tiers]}
      />
    </div>
  );
}
