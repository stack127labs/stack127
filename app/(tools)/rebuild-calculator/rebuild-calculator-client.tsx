"use client";

import { type FormEvent, useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { ChoiceGroup } from "@/components/ui/choices";
import { DataTable } from "@/components/ui/data-table";
import { EmptyState } from "@/components/ui/empty-state";
import { SplitBar } from "@/components/ui/meter";
import { NumberField } from "@/components/ui/number-field";
import { type BadgeTone, Stats, StatusDot } from "@/components/ui/results";
import { Select } from "@/components/ui/select";
import { StatusMessage } from "@/components/ui/status-message";
import { cx } from "@/components/ui/styles";
import {
  calculateRebuildExposure,
  RAID_LEVELS,
  type RaidLevel,
  type RebuildExposureResult,
  type RebuildField,
} from "@/lib/rebuild-calculator/engine";

type Raw = {
  level: string;
  drives: string;
  size: string;
  speed: string;
  ure: string;
  wait: string;
  scope: string;
};

type Success = Extract<RebuildExposureResult, { status: "success" }>;
type Errors = Partial<Record<RebuildField, string>>;

const EMPTY: Raw = { level: "", drives: "", size: "", speed: "", ure: "", wait: "", scope: "" };

const SAMPLE: Raw = {
  level: "raid5",
  drives: "6",
  size: "16",
  speed: "150",
  ure: "15",
  wait: "24",
  scope: "100",
};

const LEVEL_CHOICES = RAID_LEVELS.map((level) => ({ value: level, label: level.slice(4) }));

const URE_OPTIONS = [
  { value: "14", label: "1 in 10¹⁴ (desktop)" },
  { value: "15", label: "1 in 10¹⁵ (NAS)" },
  { value: "16", label: "1 in 10¹⁶ (enterprise)" },
];

const URE_CLASS: Record<string, { label: string; className: string }> = {
  "14": { label: "10¹⁴", className: "Desktop SATA" },
  "15": { label: "10¹⁵", className: "NAS / Pro SATA" },
  "16": { label: "10¹⁶", className: "Enterprise SAS" },
};

function levelLabel(level: RaidLevel) {
  return `RAID ${level.slice(4)}`;
}

/** Maps a pasted or bridged level ("raid5", "5", "RAID 5") to an engine level. */
function parseLevel(value: string | null): string {
  if (!value) return "";
  const digits = value.toLowerCase().replace(/[^0-9]/g, "");
  const level = `raid${digits}`;
  return (RAID_LEVELS as readonly string[]).includes(level) ? level : "";
}

function engineInput(raw: Raw) {
  return {
    raidLevel: raw.level,
    driveCount: raw.drives.trim(),
    driveCapacity: raw.size.trim(),
    capacityUnit: "TB",
    rebuildThroughput: raw.speed.trim(),
    memberReadScope: raw.scope.trim() || "100",
    ureExponent: raw.ure,
    replacementDelay: raw.wait.trim() || "0",
  };
}

function duration(seconds: number) {
  const totalMinutes = Math.round(seconds / 60);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  if (hours >= 72) {
    const days = Math.floor(hours / 24);
    return `${days}d ${hours % 24}h`;
  }
  return `${hours}h ${String(minutes).padStart(2, "0")}m`;
}

function dataSize(bytes: number) {
  if (bytes >= 1e12) return `${(bytes / 1e12).toFixed(1)} TB`;
  return `${(bytes / 1e9).toFixed(0)} GB`;
}

function percent(probability: number) {
  const value = probability * 100;
  if (value >= 99.95) return ">99.9%";
  if (value > 0 && value < 0.1) return "<0.1%";
  return `${value.toFixed(1)}%`;
}

/** Chance the rebuild sees more read errors than the level can absorb (Poisson). */
function fatalProbability(lambda: number, tolerance: number) {
  if (tolerance <= 0) return -Math.expm1(-lambda);
  return Math.max(0, 1 - Math.exp(-lambda) * (1 + lambda));
}

function riskOf(probability: number): { tone: BadgeTone; label: string } {
  if (probability >= 0.5) return { tone: "danger", label: "Critical" };
  if (probability >= 0.1) return { tone: "warning", label: "High" };
  return { tone: "success", label: "Low" };
}

const toneText: Record<BadgeTone, string> = {
  neutral: "text-fg",
  accent: "text-accent-text",
  success: "text-success",
  warning: "text-warning",
  danger: "text-danger",
};

type SensitivityRow = {
  exponent: string;
  lambda: number;
  probability: number;
  fatal: number;
};

function sensitivityRows(raw: Raw, tolerance: number): SensitivityRow[] {
  return ["14", "15", "16"].flatMap((exponent) => {
    const result = calculateRebuildExposure(engineInput({ ...raw, ure: exponent }));
    if (result.status !== "success") return [];
    return [
      {
        exponent,
        lambda: result.lambda,
        probability: result.readErrorProbability,
        fatal: fatalProbability(result.lambda, tolerance),
      },
    ];
  });
}

type Shown = { raw: Raw; result: Success; raid6: Success | null };

function run(raw: Raw): { shown: Shown } | { errors: Errors } {
  const result = calculateRebuildExposure(engineInput(raw));
  if (result.status !== "success") return { errors: result.errors };
  let raid6: Success | null = null;
  if (result.input.raidLevel === "raid5") {
    const alt = calculateRebuildExposure(engineInput({ ...raw, level: "raid6" }));
    if (alt.status === "success") raid6 = alt;
  }
  return { shown: { raw, result, raid6 } };
}

export function RebuildCalculatorClient() {
  const [raw, setRaw] = useState<Raw>(EMPTY);
  const [errors, setErrors] = useState<Errors>({});
  const [shown, setShown] = useState<Shown | null>(null);
  const [stale, setStale] = useState(false);

  const dirty = Object.values(raw).some((value) => value.trim() !== "");

  function update(key: keyof Raw, value: string) {
    setRaw((current) => ({ ...current, [key]: value }));
    if (shown) setStale(true);
  }

  function calculate(next: Raw) {
    const outcome = run(next);
    if ("errors" in outcome) {
      setErrors(outcome.errors);
      return;
    }
    setErrors({});
    setShown(outcome.shown);
    setStale(false);
  }

  // Bridged links (?level=raid5&drives=6&size=16) pre-fill the form and run when complete.
  useEffect(() => {
    const params = new URL(window.location.href).searchParams;
    const keys = ["level", "drives", "size", "speed", "ure", "wait", "scope"];
    if (!keys.some((key) => params.has(key))) return;
    const ure = params.get("ure")?.replace(/^1e/i, "") ?? "";
    const prefill: Raw = {
      level: parseLevel(params.get("level")),
      drives: params.get("drives") ?? "",
      size: params.get("size") ?? "",
      speed: params.get("speed") ?? "",
      ure: ["14", "15", "16"].includes(ure) ? ure : "",
      wait: params.get("wait") ?? "",
      scope: params.get("scope") ?? "",
    };
    setRaw(prefill);
    const outcome = run(prefill);
    if ("shown" in outcome) {
      setShown(outcome.shown);
      setStale(false);
    }
  }, []);

  function submit(event: FormEvent) {
    event.preventDefault();
    calculate(raw);
  }

  function trySample() {
    setRaw(SAMPLE);
    calculate(SAMPLE);
  }

  function switchToRaid6() {
    const next = { ...raw, ...(shown?.raw ?? {}), level: "raid6" };
    setRaw(next);
    calculate(next);
  }

  function reset() {
    setRaw(EMPTY);
    setErrors({});
    setShown(null);
    setStale(false);
  }

  return (
    <div className="grid gap-10 border-t border-line pt-7 @3xl:grid-cols-[18.5rem_minmax(0,1fr)] @3xl:gap-10">
      <form
        className="flex min-w-0 flex-col gap-3.5 @3xl:border-r @3xl:border-line @3xl:pr-8"
        noValidate
        onSubmit={submit}
      >
        <ChoiceGroup
          choices={LEVEL_CHOICES}
          hint={errors.raidLevel ? <span className="text-danger">{errors.raidLevel}</span> : null}
          label="RAID level"
          look="segmented"
          onChange={(value) => update("level", String(value))}
          value={raw.level}
        />

        <div className="grid grid-cols-2 gap-2.5">
          <NumberField
            error={errors.driveCount}
            inputMode="numeric"
            label="Drives"
            onChange={(event) => update("drives", event.target.value)}
            placeholder="6"
            value={raw.drives}
          />
          <NumberField
            error={errors.driveCapacity}
            label="Size"
            onChange={(event) => update("size", event.target.value)}
            placeholder="16"
            unit="TB"
            value={raw.size}
          />
        </div>

        <NumberField
          error={errors.rebuildThroughput}
          hint="Total read speed across the array"
          label="Rebuild speed"
          onChange={(event) => update("speed", event.target.value)}
          placeholder="150"
          unit="MB/s"
          value={raw.speed}
        />

        <Select
          error={errors.ureExponent}
          label="Drive URE"
          onChange={(value) => update("ure", value ?? "")}
          options={URE_OPTIONS}
          placeholder="Choose spec"
          value={raw.ure || null}
        />

        <div className="grid grid-cols-2 gap-2.5">
          <NumberField
            error={errors.replacementDelay}
            label="Wait"
            onChange={(event) => update("wait", event.target.value)}
            placeholder="Optional"
            unit="h"
            value={raw.wait}
          />
          <NumberField
            error={errors.memberReadScope}
            label="Scope"
            onChange={(event) => update("scope", event.target.value)}
            placeholder="100"
            unit="%"
            value={raw.scope}
          />
        </div>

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

      <section aria-label="Rebuild exposure" className="min-w-0">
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
                  Try RAID 5 with 6 × 16 TB
                </Button>
              }
              description="Shows the degraded window, the data a rebuild has to read, and the odds of a read error your RAID level cannot absorb."
              title="Enter your array to see rebuild risk"
            />
          </div>
        ) : (
          <Result onSwitch={switchToRaid6} shown={shown} stale={stale} />
        )}
      </section>
    </div>
  );
}

function Result({
  shown,
  stale,
  onSwitch,
}: {
  shown: Shown;
  stale: boolean;
  onSwitch: () => void;
}) {
  const { result, raid6, raw } = shown;
  const tolerance = result.readErrorTolerance;
  const fatal = fatalProbability(result.lambda, tolerance);
  const risk = riskOf(fatal);
  const windowTone: BadgeTone =
    result.degradedSeconds >= 48 * 3600
      ? "warning"
      : result.degradedSeconds >= 24 * 3600
        ? "neutral"
        : "success";
  const level = levelLabel(result.input.raidLevel);
  const rows = sensitivityRows(raw, tolerance);
  const raid6Fatal = raid6 ? fatalProbability(raid6.lambda, raid6.readErrorTolerance) : null;

  return (
    <div className={cx("flex flex-col gap-6 transition-opacity", stale && "opacity-60")}>
      <Stats
        items={[
          {
            label: "Degraded window",
            value: <span className={toneText[windowTone]}>{duration(result.degradedSeconds)}</span>,
          },
          {
            label: "Data read",
            value: dataSize(result.readBytes),
            note: `${result.sourceDriveEquivalents} drive${result.sourceDriveEquivalents === 1 ? "" : "s"} × ${result.input.memberReadScope}%`,
          },
          {
            label: "P(≥1 URE)",
            value: (
              <span className={toneText[riskOf(result.readErrorProbability).tone]}>
                {percent(result.readErrorProbability)}
              </span>
            ),
            note: tolerance > 0 ? `Fatal (≥2): ${percent(fatal)}` : undefined,
          },
          {
            label: "URE tolerance",
            value: (
              <span className={tolerance > 0 ? "text-success" : "text-danger"}>
                {tolerance} {tolerance === 1 ? "error" : "errors"}
              </span>
            ),
            note: result.input.raidLevel === "raid10" ? "Per mirror pair" : undefined,
          },
        ]}
      />

      <SplitBar
        format={duration}
        label={`Total degraded exposure (${duration(result.degradedSeconds)})`}
        segments={[
          ...(result.replacementDelaySeconds > 0
            ? [
                {
                  label: "Replacement wait",
                  value: result.replacementDelaySeconds,
                  tone: "data-4" as const,
                },
              ]
            : []),
          { label: "Rebuild copy", value: result.copySeconds, tone: "data-2" as const },
        ]}
      />

      {raid6 && raid6Fatal !== null ? (
        <div className="flex flex-wrap items-center justify-between gap-3 border-y border-line py-3 text-sm">
          <span className="text-muted">
            Switch the same {result.input.driveCount} × {result.input.driveCapacity} TB array to{" "}
            <strong className="font-medium text-fg">RAID 6</strong>
          </span>
          <span className="flex items-center gap-3">
            <StatusDot tone={riskOf(raid6Fatal).tone}>
              Survives 1 URE · fatal {percent(raid6Fatal)}
            </StatusDot>
            <Button onClick={onSwitch} size="sm" variant="secondary">
              Switch
            </Button>
          </span>
        </div>
      ) : null}

      {rows.length ? (
        <DataTable
          columns={[
            {
              key: "exponent",
              label: "Drive URE",
              render: (row: SensitivityRow) => (
                <span
                  className={cx(
                    "font-mono",
                    row.exponent === raw.ure ? "text-accent-text" : "text-fg",
                  )}
                >
                  {URE_CLASS[row.exponent]?.label}
                </span>
              ),
            },
            {
              key: "class",
              label: "Class",
              value: (row: SensitivityRow) => URE_CLASS[row.exponent]?.className,
              render: (row: SensitivityRow) => (
                <span className="text-muted">{URE_CLASS[row.exponent]?.className}</span>
              ),
            },
            {
              key: "lambda",
              label: "λ",
              type: "number",
              format: (value) => value.toFixed(2),
              hideBelow: "sm",
            },
            {
              key: "probability",
              label: "P(≥1 URE)",
              type: "number",
              render: (row: SensitivityRow) => (
                <span className={toneText[riskOf(row.probability).tone]}>
                  {percent(row.probability)}
                </span>
              ),
            },
            {
              key: "fatal",
              label: level,
              render: (row: SensitivityRow) => {
                const rowRisk = riskOf(row.fatal);
                return <StatusDot tone={rowRisk.tone}>{rowRisk.label}</StatusDot>;
              },
            },
          ]}
          label={`URE sensitivity for this ${level} rebuild`}
          rowKey="exponent"
          rows={rows}
        />
      ) : null}

      <p className="text-xs text-faint">
        {level} risk is {risk.label.toLowerCase()}: {percent(fatal)} chance the rebuild hits more
        read errors than it can absorb. Poisson model on the spec-sheet URE rate.
      </p>
    </div>
  );
}
