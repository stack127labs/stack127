"use client";

import { type FormEvent, useState } from "react";
import { Button } from "@/components/ui/button";
import { ChoiceGroup, Switch } from "@/components/ui/choices";
import { DataTable } from "@/components/ui/data-table";
import { Disclosure } from "@/components/ui/disclosure";
import { EmptyState } from "@/components/ui/empty-state";
import { NumberField } from "@/components/ui/number-field";
import { Stats, StatusDot } from "@/components/ui/results";
import { StatusMessage } from "@/components/ui/status-message";
import { cx } from "@/components/ui/styles";
import {
  type Backup321CalculationValues,
  type Backup321DisplayUnit,
  type Backup321Input,
  type Backup321Model,
  type Backup321SourceUnit,
  calculateBackup321Capacity,
  formatBackup321Capacity,
} from "@/lib/storage/backup-321";

type Fields = {
  sourceData: string;
  sourceUnit: Backup321SourceUnit;
  annualGrowth: string;
  horizonYears: string;
  backupModel: Backup321Model;
  retainedPoints: string;
  changedPerBackup: string;
  headroom: string;
  displayUnit: Backup321DisplayUnit;
  recoveryChecksEnabled: boolean;
  backupIntervalHours: string;
  targetRpoHours: string;
  targetRtoHours: string;
  localRestoreMbps: string;
  offsiteRestoreMbps: string;
  transferEfficiency: string;
};

type ShownResult = { kind: "result"; values: Backup321CalculationValues; fields: Fields };
type Shown = { kind: "error"; messages: string[] } | ShownResult;

type RecoveryRow = {
  id: string;
  check: string;
  measured: string;
  target: string;
  passes: boolean;
  failText: string;
};

const EMPTY: Fields = {
  sourceData: "",
  sourceUnit: "TB",
  annualGrowth: "",
  horizonYears: "",
  backupModel: "full-plus-incremental",
  retainedPoints: "",
  changedPerBackup: "",
  headroom: "",
  displayUnit: "TB",
  recoveryChecksEnabled: false,
  backupIntervalHours: "",
  targetRpoHours: "",
  targetRtoHours: "",
  localRestoreMbps: "",
  offsiteRestoreMbps: "",
  transferEfficiency: "",
};

const SAMPLE: Fields = {
  ...EMPTY,
  sourceData: "2",
  annualGrowth: "20",
  horizonYears: "3",
  retainedPoints: "30",
  changedPerBackup: "5",
  recoveryChecksEnabled: true,
  backupIntervalHours: "24",
  targetRpoHours: "24",
  targetRtoHours: "12",
  localRestoreMbps: "1000",
  offsiteRestoreMbps: "100",
};

const DEFAULT_HEADROOM = "20";
const DEFAULT_EFFICIENCY = "80";
const OFFSITE_PRICE_PER_TB = 6;

const LABELS: Record<string, string> = {
  sourceData: "Source data",
  annualGrowth: "Growth / yr",
  horizonYears: "Horizon",
  retainedPoints: "Points",
  changedPerBackup: "Change / run",
  headroom: "Headroom",
  backupIntervalHours: "Backup every",
  targetRpoHours: "RPO target",
  targetRtoHours: "RTO target",
  localRestoreMbps: "LAN restore",
  offsiteRestoreMbps: "Off-site restore",
  transferEfficiency: "Link efficiency",
};

function hoursMinutes(seconds: bigint) {
  const totalMinutes = Number((seconds + 59n) / 60n);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  if (hours === 0) return `${minutes}m`;
  return `${hours}h ${String(minutes).padStart(2, "0")}m`;
}

function speed(mbps: string) {
  const value = Number(mbps);
  return value >= 1000 ? `${Math.round((value / 1000) * 100) / 100} Gbps` : `${value} Mbps`;
}

function runBackup(fields: Fields): Shown {
  const input: Backup321Input = {
    sourceData: fields.sourceData.trim(),
    sourceUnit: fields.sourceUnit,
    annualGrowth: fields.annualGrowth.trim(),
    horizonYears: fields.horizonYears.trim(),
    backupModel: fields.backupModel,
    retainedPoints: fields.retainedPoints.trim(),
    // Full-only ignores churn, so a blank field there shouldn't block the plan.
    changedPerBackup:
      fields.backupModel === "full-only" && !fields.changedPerBackup.trim()
        ? "0"
        : fields.changedPerBackup.trim(),
    headroom: fields.headroom.trim() || DEFAULT_HEADROOM,
    recoveryChecksEnabled: fields.recoveryChecksEnabled,
    backupIntervalHours: fields.backupIntervalHours.trim(),
    targetRpoHours: fields.targetRpoHours.trim(),
    targetRtoHours: fields.targetRtoHours.trim(),
    localRestoreMbps: fields.localRestoreMbps.trim(),
    offsiteRestoreMbps: fields.offsiteRestoreMbps.trim(),
    transferEfficiency: fields.transferEfficiency.trim() || DEFAULT_EFFICIENCY,
    displayUnit: fields.displayUnit,
  };
  const result = calculateBackup321Capacity(input);
  if (result.status !== "valid" || !result.values) {
    return {
      kind: "error",
      messages: result.issues.map((issue) =>
        issue.path && LABELS[issue.path]
          ? `${LABELS[issue.path]}: ${issue.message}`
          : issue.message,
      ),
    };
  }
  return { kind: "result", values: result.values, fields };
}

export function Backup321CalculatorClient() {
  const [fields, setFields] = useState<Fields>(EMPTY);
  const [shown, setShown] = useState<Shown | null>(null);
  const [stale, setStale] = useState(false);

  const dirty = (Object.keys(EMPTY) as (keyof Fields)[]).some((key) => fields[key] !== EMPTY[key]);

  function set<K extends keyof Fields>(key: K, value: Fields[K]) {
    setFields((current) => ({ ...current, [key]: value }));
    if (shown) setStale(true);
  }

  const text = (key: keyof Fields) => ({
    value: String(fields[key]),
    onChange: (event: { target: { value: string } }) =>
      set(key, event.target.value as Fields[typeof key]),
  });

  function calculate(next = fields) {
    setShown(runBackup(next));
    setStale(false);
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    calculate();
  }

  function trySample() {
    setFields(SAMPLE);
    calculate(SAMPLE);
  }

  function reset() {
    setFields(EMPTY);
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
        <NumberField
          label="Source data"
          onUnitChange={(unit) => {
            if (unit === "GB" || unit === "TB" || unit === "GiB" || unit === "TiB") {
              set("sourceUnit", unit);
            }
          }}
          placeholder="2"
          unitValue={fields.sourceUnit}
          units={[
            { value: "GB", label: "GB" },
            { value: "TB", label: "TB" },
            { value: "GiB", label: "GiB" },
            { value: "TiB", label: "TiB" },
          ]}
          {...text("sourceData")}
        />

        <div className="grid grid-cols-2 gap-2.5">
          <NumberField label="Growth / yr" placeholder="20" unit="%" {...text("annualGrowth")} />
          <NumberField
            inputMode="numeric"
            label="Horizon"
            placeholder="3"
            unit="yrs"
            {...text("horizonYears")}
          />
        </div>

        <ChoiceGroup
          choices={[
            { value: "full-plus-incremental", label: "Full + Incr" },
            { value: "full-only", label: "Full only" },
          ]}
          label="Backup model"
          look="segmented"
          onChange={(value) => {
            if (value === "full-plus-incremental" || value === "full-only") {
              set("backupModel", value);
            }
          }}
          value={fields.backupModel}
        />

        <div className="grid grid-cols-2 gap-2.5">
          <NumberField
            inputMode="numeric"
            label="Points"
            placeholder="30"
            {...text("retainedPoints")}
          />
          <NumberField
            disabled={fields.backupModel === "full-only"}
            label="Change / run"
            placeholder="5"
            unit="%"
            {...text("changedPerBackup")}
          />
        </div>

        <Disclosure title="Headroom & display unit">
          <div className="flex flex-col gap-3">
            <NumberField
              hint="Added to each backup target. Default 20%."
              label="Headroom"
              placeholder={DEFAULT_HEADROOM}
              unit="%"
              {...text("headroom")}
            />
            <ChoiceGroup
              choices={[
                { value: "TB", label: "TB" },
                { value: "TiB", label: "TiB" },
              ]}
              label="Display unit"
              look="segmented"
              onChange={(value) => {
                if (value === "TB" || value === "TiB") set("displayUnit", value);
              }}
              value={fields.displayUnit}
            />
          </div>
        </Disclosure>

        <Switch
          checked={fields.recoveryChecksEnabled}
          label="Check RPO & RTO (optional)"
          onChange={(event) => set("recoveryChecksEnabled", event.target.checked)}
        />

        {fields.recoveryChecksEnabled ? (
          <div className="flex flex-col gap-3">
            <div className="grid grid-cols-3 gap-2">
              <NumberField
                inputMode="numeric"
                label="Every"
                placeholder="24"
                unit="h"
                {...text("backupIntervalHours")}
              />
              <NumberField
                inputMode="numeric"
                label="RPO"
                placeholder="24"
                unit="h"
                {...text("targetRpoHours")}
              />
              <NumberField
                inputMode="numeric"
                label="RTO"
                placeholder="12"
                unit="h"
                {...text("targetRtoHours")}
              />
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <NumberField
                label="LAN restore"
                placeholder="1000"
                unit="Mbps"
                {...text("localRestoreMbps")}
              />
              <NumberField
                label="Off-site"
                placeholder="100"
                unit="Mbps"
                {...text("offsiteRestoreMbps")}
              />
            </div>
            <NumberField
              hint="Real throughput vs link speed. Default 80%."
              label="Link efficiency"
              placeholder={DEFAULT_EFFICIENCY}
              unit="%"
              {...text("transferEfficiency")}
            />
          </div>
        ) : null}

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

      <section aria-label="3-2-1 backup sizing result" className="min-w-0">
        {stale ? (
          <StatusMessage className="mb-4" tone="neutral">
            Inputs changed. Click Calculate to update.
          </StatusMessage>
        ) : null}

        {!shown ? (
          <div className="py-6 @3xl:py-12">
            <EmptyState
              action={
                <Button onClick={trySample} size="sm" variant="secondary">
                  Try 2 TB growing 20% a year
                </Button>
              }
              description="Sizes your local NAS and off-site copy with growth, retention and churn, and checks how long a full restore takes."
              title="Enter your data size to plan 3 copies"
            />
          </div>
        ) : shown.kind === "error" ? (
          <div className="flex flex-col gap-2">
            {[...new Set(shown.messages)].slice(0, 6).map((message) => (
              <StatusMessage key={message} tone="danger">
                {message}
              </StatusMessage>
            ))}
          </div>
        ) : (
          <BackupResult shown={shown} stale={stale} />
        )}
      </section>
    </div>
  );
}

function BackupResult({ shown, stale }: { shown: ShownResult; stale: boolean }) {
  const { values, fields } = shown;
  const unit = fields.displayUnit;
  const fmt = (bytes: bigint) => formatBackup321Capacity(bytes, unit);
  const horizon = Number(fields.horizonYears);
  const target = values.targetBytes.value;
  const headroomPct = values.headroomBasisPoints / 100;
  const monthlyCost = Math.round((Number(target) / 1e12) * OFFSITE_PRICE_PER_TB);

  // The same headroom on the other backup model, so the strip compares like with like.
  const withHeadroom = (bytes: bigint) =>
    bytes + (bytes * BigInt(values.headroomBasisPoints) + 9_999n) / 10_000n;
  const fullTarget = withHeadroom(values.fullOnlyRepositoryBytes.value);
  const incrTarget = withHeadroom(values.fullPlusIncrementalRepositoryBytes.value);
  const saving =
    fullTarget > 0n ? Math.round((1 - Number(incrTarget) / Number(fullTarget)) * 100) : 0;

  const recovery = values.recovery;
  const rows: RecoveryRow[] = recovery
    ? [
        {
          id: "rpo",
          check: "RPO (backup interval)",
          measured: `${fields.backupIntervalHours.trim()}h`,
          target: `≤ ${fields.targetRpoHours.trim()}h`,
          passes: recovery.rpoPasses,
          failText: "Fails RPO",
        },
        {
          id: "local",
          check: `Local restore (${speed(fields.localRestoreMbps)})`,
          measured: hoursMinutes(recovery.localRestoreSeconds.value),
          target: `≤ ${fields.targetRtoHours.trim()}h`,
          passes: recovery.localRtoPasses,
          failText: "Fails RTO",
        },
        {
          id: "offsite",
          check: `Off-site restore (${speed(fields.offsiteRestoreMbps)})`,
          measured: hoursMinutes(recovery.offsiteRestoreSeconds.value),
          target: `≤ ${fields.targetRtoHours.trim()}h`,
          passes: recovery.offsiteRtoPasses,
          failText: "Fails RTO",
        },
      ]
    : [];

  return (
    <div className={cx("flex flex-col gap-5 transition-opacity", stale && "opacity-60")}>
      <Stats
        items={[
          {
            label: `Copy 1 · Source${horizon > 0 ? ` (Yr ${horizon})` : ""}`,
            value: fmt(values.projectedSourceBytes.value),
            note: `From ${fmt(values.sourceBytes.value)}`,
          },
          {
            label: "Copy 2 · Local NAS",
            value: <span className="text-accent-text">{fmt(target)}</span>,
            note: `+${headroomPct}% headroom`,
          },
          {
            label: "Copy 3 · Off-site",
            value: fmt(target),
            note: `~$${monthlyCost.toLocaleString("en-US")}/mo at $${OFFSITE_PRICE_PER_TB}/TB`,
          },
        ]}
      />

      {fullTarget !== incrTarget &&
      (values.backupModel === "full-plus-incremental" || values.changedPerBackupBasisPoints > 0) ? (
        <div className="flex flex-wrap items-center justify-between gap-3 border-y border-line py-3 text-sm">
          <span className="text-muted">
            {values.backupModel === "full-plus-incremental"
              ? `Incremental vs ${values.retainedPoints} full copies`
              : `Full + incremental instead of ${values.retainedPoints} full copies`}
          </span>
          <strong className="tabular font-mono font-medium text-fg">
            {fmt(incrTarget)} vs {fmt(fullTarget)} (−{saving}%)
          </strong>
        </div>
      ) : null}

      {recovery ? (
        <DataTable
          columns={[
            { key: "check", label: "Recovery check" },
            {
              key: "measured",
              label: "Measured",
              render: (row: RecoveryRow) => (
                <span className={cx("tabular font-mono text-sm", !row.passes && "text-danger")}>
                  {row.measured}
                </span>
              ),
            },
            {
              key: "target",
              label: "Target",
              render: (row: RecoveryRow) => (
                <span className="tabular font-mono text-sm">{row.target}</span>
              ),
            },
            {
              key: "status",
              label: "Status",
              value: (row: RecoveryRow) => (row.passes ? "Pass" : row.failText),
              render: (row: RecoveryRow) => (
                <StatusDot tone={row.passes ? "success" : "danger"}>
                  {row.passes ? "Pass" : row.failText}
                </StatusDot>
              ),
            },
          ]}
          label="RPO and RTO recovery checks"
          rowKey="id"
          rows={rows}
        />
      ) : null}

      <p className="text-xs text-faint">
        Off-site cost is a rough guide at ${OFFSITE_PRICE_PER_TB}/TB a month. We don't check where
        copies live, encryption, or whether restores work.
      </p>
    </div>
  );
}
