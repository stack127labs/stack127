"use client";

import { type FormEvent, useState } from "react";
import { Button } from "@/components/ui/button";
import { ChoiceGroup } from "@/components/ui/choices";
import { EmptyState } from "@/components/ui/empty-state";
import { SplitBar } from "@/components/ui/meter";
import { NumberField } from "@/components/ui/number-field";
import { RepeatableList } from "@/components/ui/repeatable-list";
import { DetailList, Stats } from "@/components/ui/results";
import { StatusMessage } from "@/components/ui/status-message";
import { cx } from "@/components/ui/styles";
import {
  calculateUnraidCapacity,
  formatUnraidBytes,
  parseUnraidCapacity,
  UNRAID_CURRENT_ROW_LIMIT,
  type UnraidCalculationValues,
  type UnraidParityMode,
} from "@/lib/storage/unraid";

type Disk = { id: string; size: string };

type ParitySwap = {
  parityIndex: number;
  oldParity: string;
  newParity: string;
  projectedDataBytes: bigint;
  gainBytes: bigint;
  newCeilingBytes: bigint;
};

type ShownResult = {
  kind: "result";
  values: UnraidCalculationValues;
  paritySizes: string[];
  proposedSize: string;
  swap: ParitySwap | null;
};

type Shown = { kind: "error"; message: string } | ShownResult;

const SAMPLE = { parity: ["14", ""], data: ["14", "12", "8", "8"], proposed: "20" };

let nextDiskId = 0;
const newDisk = (size = ""): Disk => {
  nextDiskId += 1;
  return { id: `disk-${nextDiskId}`, size };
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

const parityCount = (mode: UnraidParityMode) => (mode === "none" ? 0 : mode === "single" ? 1 : 2);

const tb = (bytes: bigint) => formatUnraidBytes(bytes, "TB");
const tib = (bytes: bigint) => formatUnraidBytes(bytes, "TiB");
const toTb = (bytes: bigint) => Number(bytes) / 1e12;

function parseOrThrow(size: string, label: string) {
  try {
    return parseUnraidCapacity(size.trim(), "TB").bytes;
  } catch (error) {
    const reason = error instanceof Error ? error.message : "Enter a capacity.";
    throw new Error(`${label}: ${reason}`);
  }
}

function runUnraid(
  mode: UnraidParityMode,
  paritySizes: string[],
  dataSizes: string[],
  proposedSize: string,
): Shown {
  const count = parityCount(mode);
  const activeParity = paritySizes.slice(0, count);
  let parity: { id: string; capacityBytes: bigint }[];
  let data: { id: string; capacityBytes: bigint }[];
  let proposed: { id: string; capacityBytes: bigint } | null = null;
  try {
    parity = activeParity.map((size, index) => ({
      id: `parity-${index + 1}`,
      capacityBytes: parseOrThrow(size, `Parity ${index + 1}`),
    }));
    if (dataSizes.length === 0) throw new Error("Add at least one data disk.");
    data = dataSizes.map((size, index) => ({
      id: `data-${index + 1}`,
      capacityBytes: parseOrThrow(size, `Disk ${index + 1}`),
    }));
    if (proposedSize.trim()) {
      proposed = {
        id: "proposed-data-1",
        capacityBytes: parseOrThrow(proposedSize, "Test new disk"),
      };
    }
  } catch (error) {
    return { kind: "error", message: error instanceof Error ? error.message : "Check the disks." };
  }

  const result = calculateUnraidCapacity({ parityMode: mode, parity, data, proposed });
  if (result.status !== "valid" || !result.values) {
    const largest = data.reduce((top, row) => bigMax(top, row.capacityBytes), 0n);
    const messages = result.issues.map((issue) => {
      if (issue.code === "parity-too-small" && issue.path) {
        const index = Number(issue.path.replace("parity-", ""));
        return `Parity ${index} must be at least as large as your largest data disk (${tb(largest)}).`;
      }
      return issue.message;
    });
    return { kind: "error", message: [...new Set(messages)].join(" ") };
  }

  const values = result.values;
  let swap: ParitySwap | null = null;
  if (values.growth.status === "blocked" && values.growth.dependencies.length === 1 && proposed) {
    // Parity swap: the new disk becomes parity, the old parity drive joins the array as data.
    const parityIndex = Number(values.growth.dependencies[0].replace("parity-", "")) - 1;
    const oldParity = parity[parityIndex].capacityBytes;
    const afterParity = parity.map((row, index) =>
      index === parityIndex ? proposed.capacityBytes : row.capacityBytes,
    );
    const newCeiling = afterParity.reduce(bigMin);
    swap = {
      parityIndex,
      oldParity: activeParity[parityIndex],
      newParity: proposedSize.trim(),
      projectedDataBytes: values.dataCapacityBytes.value + oldParity,
      gainBytes: oldParity,
      newCeilingBytes: newCeiling,
    };
  }

  return {
    kind: "result",
    values,
    paritySizes: activeParity,
    proposedSize: proposedSize.trim(),
    swap,
  };
}

export function UnraidCalculatorClient() {
  const [mode, setMode] = useState<UnraidParityMode>("single");
  const [paritySizes, setParitySizes] = useState<string[]>(["", ""]);
  const [disks, setDisks] = useState<Disk[]>([newDisk()]);
  const [proposed, setProposed] = useState("");
  const [shown, setShown] = useState<Shown | null>(null);
  const [stale, setStale] = useState(false);

  const dirty =
    paritySizes.some((size) => size.trim() !== "") ||
    disks.some((disk) => disk.size.trim() !== "") ||
    disks.length > 1 ||
    proposed.trim() !== "";

  function markStale() {
    if (shown) setStale(true);
  }

  function calculate(
    nextMode = mode,
    nextParity = paritySizes,
    nextDisks = disks,
    nextProposed = proposed,
  ) {
    setShown(
      runUnraid(
        nextMode,
        nextParity,
        nextDisks.map((disk) => disk.size),
        nextProposed,
      ),
    );
    setStale(false);
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    calculate();
  }

  function trySample() {
    const nextDisks = SAMPLE.data.map((size) => newDisk(size));
    setMode("single");
    setParitySizes(SAMPLE.parity);
    setDisks(nextDisks);
    setProposed(SAMPLE.proposed);
    calculate("single", SAMPLE.parity, nextDisks, SAMPLE.proposed);
  }

  function applySwap(swap: ParitySwap) {
    const nextParity = paritySizes.map((size, index) =>
      index === swap.parityIndex ? swap.newParity : size,
    );
    const nextDisks = [...disks, newDisk(swap.oldParity)];
    setParitySizes(nextParity);
    setDisks(nextDisks);
    setProposed("");
    calculate(mode, nextParity, nextDisks, "");
  }

  function reset() {
    setMode("single");
    setParitySizes(["", ""]);
    setDisks([newDisk()]);
    setProposed("");
    setShown(null);
    setStale(false);
  }

  return (
    <div className="grid gap-10 border-t border-line pt-7 @3xl:grid-cols-[18.5rem_minmax(0,1fr)] @3xl:gap-10">
      <form
        className="flex min-w-0 flex-col gap-4 @3xl:border-r @3xl:border-line @3xl:pr-8"
        noValidate
        onSubmit={handleSubmit}
      >
        <ChoiceGroup
          choices={[
            { value: "none", label: "None" },
            { value: "single", label: "Single" },
            { value: "dual", label: "Dual" },
          ]}
          label="Parity"
          look="segmented"
          onChange={(value) => {
            if (value === "none" || value === "single" || value === "dual") {
              setMode(value);
              markStale();
            }
          }}
          value={mode}
        />

        {parityCount(mode) > 0 ? (
          <div className={cx("grid gap-2.5", parityCount(mode) === 2 && "grid-cols-2")}>
            {paritySizes.slice(0, parityCount(mode)).map((size, index) => (
              <NumberField
                key={index}
                label={`Parity ${index + 1}`}
                onChange={(event) => {
                  const next = [...paritySizes];
                  next[index] = event.target.value;
                  setParitySizes(next);
                  markStale();
                }}
                placeholder="14"
                unit="TB"
                value={size}
              />
            ))}
          </div>
        ) : null}

        <div className="flex flex-col gap-2">
          <span className="text-sm font-medium text-fg">Data slots ({disks.length})</span>
          <RepeatableList
            addLabel="Add disk"
            itemKey={(disk) => disk.id}
            items={disks}
            label="Data disks"
            max={UNRAID_CURRENT_ROW_LIMIT - parityCount(mode)}
            min={1}
            newItem={() => newDisk()}
            onChange={(next) => {
              setDisks(next);
              markStale();
            }}
            renderItem={(disk, index, update) => (
              <NumberField
                label={`Disk ${index + 1}`}
                onChange={(event) => update({ ...disk, size: event.target.value })}
                placeholder="8"
                unit="TB"
                value={disk.size}
              />
            )}
          />
        </div>

        <NumberField
          hint="Optional. Checks a bigger disk against your parity."
          label="Test new disk"
          onChange={(event) => {
            setProposed(event.target.value);
            markStale();
          }}
          placeholder="20"
          unit="TB"
          value={proposed}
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

      <section aria-label="Unraid array result" className="min-w-0">
        {stale ? (
          <StatusMessage className="mb-4" tone="neutral">
            Array changed. Click Calculate to update.
          </StatusMessage>
        ) : null}

        {!shown ? (
          <div className="py-6 @3xl:py-12">
            <EmptyState
              action={
                <Button onClick={trySample} size="sm" variant="secondary">
                  Try 14 TB parity + 4 data disks
                </Button>
              }
              description="Shows usable array space, parity, the biggest data disk you can add, and when a parity swap is needed."
              title="Add parity and data disks to size an Unraid array"
            />
          </div>
        ) : shown.kind === "error" ? (
          <StatusMessage tone="danger">{shown.message}</StatusMessage>
        ) : (
          <UnraidResult onApply={applySwap} shown={shown} stale={stale} />
        )}
      </section>
    </div>
  );
}

function UnraidResult({
  shown,
  stale,
  onApply,
}: {
  shown: ShownResult;
  stale: boolean;
  onApply: (swap: ParitySwap) => void;
}) {
  const { values, swap, proposedSize } = shown;
  const data = values.dataCapacityBytes.value;
  const parity = values.assignedParityCapacityBytes.value;
  const raw = values.rawInstalledCapacityBytes.value;
  const growth = values.growth;
  const diskCount = values.topology.length;

  const details = [
    { label: "Raw installed", value: `${tb(raw)} (${diskCount} disks)` },
    { label: "Largest data disk", value: tb(values.largestDataDriveBytes) },
  ];
  if (values.parityFloorBytes !== null && values.parityHeadroomBytes > 0n) {
    details.push({ label: "Parity headroom", value: tb(values.parityHeadroomBytes) });
  }
  if (swap) {
    details.push({ label: "New ceiling after swap", value: `≤ ${tb(swap.newCeilingBytes)}` });
  }

  return (
    <div className={cx("flex flex-col gap-5 transition-opacity", stale && "opacity-60")}>
      <Stats
        items={[
          {
            label: "Usable array",
            value: <span className="text-accent-text">{tb(data)}</span>,
            note: tib(data),
          },
          {
            label: "Parity",
            value: tb(parity),
            note:
              values.protection.guaranteedFailures === 0
                ? "No protection"
                : `${values.protection.guaranteedFailures}-drive fault`,
          },
          {
            label: "Max data disk",
            value:
              values.parityFloorBytes === null ? "Any size" : `≤ ${tb(values.parityFloorBytes)}`,
            note: values.parityFloorBytes === null ? "No parity limit" : "Set by smallest parity",
          },
        ]}
      />

      {parity > 0n ? (
        <SplitBar
          format={(value) => `${Math.round(value * 100) / 100} TB`}
          label={`${tb(raw)} raw installed`}
          segments={[
            { label: "Data", value: toTb(data), tone: "data-1" },
            { label: "Parity", value: toTb(parity), tone: "data-2" },
          ]}
        />
      ) : (
        <StatusMessage tone="warning">
          No parity. A failed disk loses everything on it.
        </StatusMessage>
      )}

      {growth.status === "eligible" ? (
        <StatusMessage tone="success">
          A {proposedSize} TB disk fits as data. The array grows to{" "}
          {tb(growth.projectedDataCapacityBytes)} (+{tb(growth.capacityGainBytes)}).
        </StatusMessage>
      ) : growth.status === "blocked" ? (
        <StatusMessage tone="warning">
          {proposedSize} TB is bigger than{" "}
          {growth.dependencies
            .map((id) => {
              const index = Number(id.replace("parity-", ""));
              return `Parity ${index} (${shown.paritySizes[index - 1]} TB)`;
            })
            .join(" and ")}
          .{" "}
          {swap ? "A parity swap is needed first." : "Upgrade both parity disks before adding it."}
        </StatusMessage>
      ) : null}

      {swap ? (
        <div className="flex flex-wrap items-center justify-between gap-3 border-y border-line py-3 text-sm">
          <span className="text-muted">
            Parity swap:{" "}
            <strong className="font-medium text-fg">
              {swap.newParity} TB → Parity {swap.parityIndex + 1}
            </strong>
            , old{" "}
            <strong className="font-medium text-fg">
              {swap.oldParity} TB → Disk{" "}
              {values.topology.filter((row) => row.role === "data").length + 1}
            </strong>
          </span>
          <span className="flex items-center gap-3">
            <strong className="tabular font-mono font-medium text-fg">
              {tb(swap.projectedDataBytes)} (+{tb(swap.gainBytes)})
            </strong>
            <Button onClick={() => onApply(swap)} size="sm" type="button" variant="secondary">
              Apply
            </Button>
          </span>
        </div>
      ) : null}

      <DetailList inline items={details} mono />
    </div>
  );
}
