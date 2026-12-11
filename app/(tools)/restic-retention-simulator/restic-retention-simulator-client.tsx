"use client";

import { type FormEvent, useMemo, useState } from "react";
import { ActionButton } from "@/components/ui/action-button";
import { Button } from "@/components/ui/button";
import { ChoiceGroup, Switch } from "@/components/ui/choices";
import { CodeBlock } from "@/components/ui/code-block";
import { DataTable } from "@/components/ui/data-table";
import { Disclosure } from "@/components/ui/disclosure";
import { EmptyState } from "@/components/ui/empty-state";
import { SplitBar } from "@/components/ui/meter";
import { NumberField } from "@/components/ui/number-field";
import { StatusDot } from "@/components/ui/results";
import { Select } from "@/components/ui/select";
import { StatusMessage } from "@/components/ui/status-message";
import { cx } from "@/components/ui/styles";
import { Tabs } from "@/components/ui/tabs";
import { TextArea } from "@/components/ui/text-field";
import {
  formatResticResult,
  type ResticGroupBy,
  type ResticResult,
  type ResticRow,
  type ResticSnapshot,
  simulateResticRetention,
} from "@/lib/restic-retention-simulator/engine";

type SnapshotSource = "90d" | "mixed" | "custom";

function buildNinetyDailySnapshots(): ResticSnapshot[] {
  const baseMs = Date.UTC(2026, 11, 10, 3, 0, 0);
  const out: ResticSnapshot[] = [];
  for (let i = 0; i < 90; i += 1) {
    const dt = new Date(baseMs - i * 86_400_000);
    const id = (0xa9f3c1e0 - i * 0x13579) >>> 0;
    out.push({
      id: id.toString(16).padStart(8, "0"),
      time: dt.toISOString(),
      hostname: "prod-db",
      paths: ["/var/lib/pg"],
      tags: ["daily"],
    });
  }
  return out;
}

const NINETY_DAILY_SNAPSHOTS = buildNinetyDailySnapshots();

const MIXED_SNAPSHOTS: ResticSnapshot[] = [
  {
    id: "9f3a12c1",
    time: "2026-12-10T03:00:00Z",
    hostname: "prod-db",
    paths: ["/srv"],
    tags: ["auto"],
  },
  {
    id: "8b2104e4",
    time: "2026-12-09T15:30:00Z",
    hostname: "prod-db",
    paths: ["/srv"],
    tags: ["manual"],
  },
  {
    id: "7c49a20b",
    time: "2026-12-09T03:00:00Z",
    hostname: "prod-db",
    paths: ["/srv"],
    tags: ["auto"],
  },
  {
    id: "6d80ef11",
    time: "2026-12-08T03:00:00Z",
    hostname: "prod-db",
    paths: ["/srv"],
    tags: ["auto"],
  },
  {
    id: "5e14bb92",
    time: "2026-12-07T03:00:00Z",
    hostname: "prod-db",
    paths: ["/srv"],
    tags: ["auto"],
  },
  {
    id: "4a93d07c",
    time: "2026-12-06T03:00:00Z",
    hostname: "prod-db",
    paths: ["/srv"],
    tags: ["auto"],
  },
  {
    id: "3b67c81d",
    time: "2026-12-05T03:00:00Z",
    hostname: "prod-db",
    paths: ["/srv"],
    tags: ["auto"],
  },
  {
    id: "2c55a93e",
    time: "2026-12-04T03:00:00Z",
    hostname: "prod-db",
    paths: ["/srv"],
    tags: ["auto"],
  },
  {
    id: "1d41f72a",
    time: "2026-12-03T03:00:00Z",
    hostname: "prod-db",
    paths: ["/srv"],
    tags: ["auto"],
  },
  {
    id: "fa12c09d",
    time: "2026-11-29T03:00:00Z",
    hostname: "prod-db",
    paths: ["/srv"],
    tags: ["auto"],
  },
  {
    id: "eb23b18c",
    time: "2026-11-22T03:00:00Z",
    hostname: "prod-db",
    paths: ["/srv"],
    tags: ["auto"],
  },
  {
    id: "dc34a27b",
    time: "2026-11-15T03:00:00Z",
    hostname: "prod-db",
    paths: ["/srv"],
    tags: ["auto"],
  },
  {
    id: "cd45936a",
    time: "2026-11-08T03:00:00Z",
    hostname: "prod-db",
    paths: ["/srv"],
    tags: ["auto"],
  },
  {
    id: "af67754e",
    time: "2026-10-31T03:00:00Z",
    hostname: "prod-db",
    paths: ["/srv"],
    tags: ["auto"],
  },
  {
    id: "8189572c",
    time: "2026-09-30T03:00:00Z",
    hostname: "prod-db",
    paths: ["/srv"],
    tags: ["auto"],
  },
  {
    id: "729a481b",
    time: "2026-08-31T03:00:00Z",
    hostname: "prod-db",
    paths: ["/srv"],
    tags: ["auto"],
  },
  {
    id: "54bc2a9f",
    time: "2026-06-30T03:00:00Z",
    hostname: "prod-db",
    paths: ["/srv"],
    tags: ["auto"],
  },
  {
    id: "27ef9d6c",
    time: "2025-12-31T03:00:00Z",
    hostname: "prod-db",
    paths: ["/srv"],
    tags: ["auto"],
  },
];

const TIMEZONES = [
  { value: "snapshot", label: "Snapshot offset (restic default)" },
  { value: "UTC", label: "UTC" },
  { value: "America/New_York", label: "America/New_York" },
  { value: "America/Los_Angeles", label: "America/Los_Angeles" },
  { value: "Europe/London", label: "Europe/London" },
  { value: "Europe/Berlin", label: "Europe/Berlin" },
  { value: "Asia/Kolkata", label: "Asia/Kolkata" },
  { value: "Asia/Tokyo", label: "Asia/Tokyo" },
] as const;

function parseCount(raw: string): number {
  const trimmed = raw.trim();
  if (trimmed === "") return 0;
  if (!/^\d+$/.test(trimmed)) return Number.NaN;
  return Number(trimmed);
}

function buildForgetCommand(input: {
  keepLast: number;
  keepDaily: number;
  keepWeekly: number;
  keepMonthly: number;
  keepYearly: number;
  groupBy: ResticGroupBy;
  dryRun: boolean;
  prune: boolean;
}): string {
  const parts = ["restic forget"];
  if (input.dryRun) parts.push("--dry-run");
  if (input.keepLast > 0) parts.push(`--keep-last ${input.keepLast}`);
  if (input.keepDaily > 0) parts.push(`--keep-daily ${input.keepDaily}`);
  if (input.keepWeekly > 0) parts.push(`--keep-weekly ${input.keepWeekly}`);
  if (input.keepMonthly > 0) parts.push(`--keep-monthly ${input.keepMonthly}`);
  if (input.keepYearly > 0) parts.push(`--keep-yearly ${input.keepYearly}`);
  parts.push(`--group-by ${input.groupBy}`);
  if (input.prune) parts.push("--prune");
  return parts.join(" ");
}

function renderSnapshotTable(rows: ResticRow[]) {
  if (rows.length === 0) {
    return (
      <EmptyState
        description="No snapshots match this filter under the current policy."
        title="No snapshots in this view"
      />
    );
  }
  return (
    <DataTable
      columns={[
        {
          key: "id",
          label: "ID",
          render: (row: ResticRow) => (
            <span
              className={cx(
                "font-mono text-xs",
                row.state === "kept" ? "font-medium text-fg" : "text-muted",
              )}
            >
              {row.id.slice(0, 8)}
            </span>
          ),
        },
        {
          key: "time",
          label: "Timestamp (UTC)",
          render: (row: ResticRow) => (
            <span className="tabular font-mono text-xs text-muted">
              {row.time.slice(0, 16).replace("T", " ")}
            </span>
          ),
        },
        {
          key: "state",
          label: "Action",
          render: (row: ResticRow) =>
            row.state === "kept" ? (
              <StatusDot tone="success">Keep</StatusDot>
            ) : (
              <StatusDot muted tone="neutral">
                Forget
              </StatusDot>
            ),
        },
        {
          key: "reasons",
          label: "Matched rules",
          render: (row: ResticRow) => (
            <span
              className={cx(
                "font-mono text-xs",
                row.state === "kept" ? "text-muted" : "text-faint",
              )}
            >
              {row.state === "kept" ? row.reasons.join(" · ") : "—"}
            </span>
          ),
        },
      ]}
      label="Restic snapshot retention decisions"
      rowKey="id"
      rows={rows}
    />
  );
}

export function ResticRetentionSimulatorClient() {
  const [keepLast, setKeepLast] = useState("");
  const [keepDaily, setKeepDaily] = useState("");
  const [keepWeekly, setKeepWeekly] = useState("");
  const [keepMonthly, setKeepMonthly] = useState("");
  const [keepYearly, setKeepYearly] = useState("");
  const [source, setSource] = useState<SnapshotSource>("90d");
  const [customJson, setCustomJson] = useState("");
  const [dryRun, setDryRun] = useState(true);
  const [prune, setPrune] = useState(true);
  const [groupBy, setGroupBy] = useState<ResticGroupBy>("host");
  const [timezone, setTimezone] = useState("snapshot");

  const [shown, setShown] = useState<{
    error: string | null;
    result: ResticResult | null;
    command: string;
  } | null>(null);
  const [stale, setStale] = useState(false);

  const dirty =
    keepLast.trim() !== "" ||
    keepDaily.trim() !== "" ||
    keepWeekly.trim() !== "" ||
    keepMonthly.trim() !== "" ||
    keepYearly.trim() !== "" ||
    customJson.trim() !== "";

  const defaultCustomJson = useMemo(() => JSON.stringify(MIXED_SNAPSHOTS.slice(0, 6), null, 2), []);

  function runSim(overrides?: {
    keepLast?: string;
    keepDaily?: string;
    keepWeekly?: string;
    keepMonthly?: string;
    keepYearly?: string;
    source?: SnapshotSource;
  }) {
    const activeSource = overrides?.source ?? source;
    let snapshots: ResticSnapshot[];
    if (activeSource === "90d") {
      snapshots = NINETY_DAILY_SNAPSHOTS;
    } else if (activeSource === "mixed") {
      snapshots = MIXED_SNAPSHOTS;
    } else {
      try {
        const parsed = JSON.parse(customJson);
        if (!Array.isArray(parsed)) {
          setShown({
            error: "Snapshot JSON must be an array (output of restic snapshots --json).",
            result: null,
            command: "",
          });
          setStale(false);
          return;
        }
        snapshots = parsed as ResticSnapshot[];
      } catch {
        setShown({
          error: "Invalid JSON. Paste the array returned by restic snapshots --json.",
          result: null,
          command: "",
        });
        setStale(false);
        return;
      }
    }

    const policy = {
      keepLast: parseCount(overrides?.keepLast ?? keepLast),
      keepDaily: parseCount(overrides?.keepDaily ?? keepDaily),
      keepWeekly: parseCount(overrides?.keepWeekly ?? keepWeekly),
      keepMonthly: parseCount(overrides?.keepMonthly ?? keepMonthly),
      keepYearly: parseCount(overrides?.keepYearly ?? keepYearly),
    };

    const result = simulateResticRetention({ snapshots, policy, groupBy, timezone });
    setShown({
      error: null,
      result,
      command:
        result.status === "valid" ? buildForgetCommand({ ...policy, groupBy, dryRun, prune }) : "",
    });
    setStale(false);
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    runSim();
  }

  function applyGfsPreset() {
    setKeepLast("3");
    setKeepDaily("7");
    setKeepWeekly("4");
    setKeepMonthly("12");
    setKeepYearly("");
    setSource("90d");
    runSim({
      keepLast: "3",
      keepDaily: "7",
      keepWeekly: "4",
      keepMonthly: "12",
      keepYearly: "",
      source: "90d",
    });
  }

  function reset() {
    setKeepLast("");
    setKeepDaily("");
    setKeepWeekly("");
    setKeepMonthly("");
    setKeepYearly("");
    setCustomJson("");
    setShown(null);
    setStale(false);
  }

  return (
    <div className="grid gap-10 border-t border-line pt-7 @3xl:grid-cols-[17.5rem_minmax(0,1fr)] @3xl:gap-10">
      <form
        className="flex min-w-0 flex-col gap-3.5 @3xl:border-r @3xl:border-line @3xl:pr-8"
        noValidate
        onSubmit={handleSubmit}
      >
        <div className="flex items-center justify-between gap-2">
          <span className="text-[0.8125rem] font-medium text-fg">Policy</span>
          <button
            className="cursor-pointer text-xs text-muted underline decoration-line-strong underline-offset-2 hover:text-fg"
            onClick={applyGfsPreset}
            type="button"
          >
            GFS 7/4/12
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <NumberField
            label="keep-last"
            onChange={(event) => {
              setKeepLast(event.target.value);
              if (shown) setStale(true);
            }}
            placeholder="3"
            value={keepLast}
          />
          <NumberField
            label="keep-daily"
            onChange={(event) => {
              setKeepDaily(event.target.value);
              if (shown) setStale(true);
            }}
            placeholder="7"
            value={keepDaily}
          />
          <NumberField
            label="keep-weekly"
            onChange={(event) => {
              setKeepWeekly(event.target.value);
              if (shown) setStale(true);
            }}
            placeholder="4"
            value={keepWeekly}
          />
          <NumberField
            label="keep-monthly"
            onChange={(event) => {
              setKeepMonthly(event.target.value);
              if (shown) setStale(true);
            }}
            placeholder="12"
            value={keepMonthly}
          />
        </div>

        <Select
          label="Snapshots"
          onChange={(value) => {
            if (value === "90d" || value === "mixed" || value === "custom") {
              setSource(value);
              if (value === "custom" && !customJson.trim()) setCustomJson(defaultCustomJson);
              if (shown) setStale(true);
            }
          }}
          options={[
            { value: "90d", label: "90 daily backups" },
            { value: "mixed", label: "18 mixed backups (18 mo)" },
            { value: "custom", label: "Paste restic snapshots --json" },
          ]}
          value={source}
        />

        {source === "custom" ? (
          <TextArea
            label="Snapshots JSON"
            mono
            onChange={(event) => {
              setCustomJson(event.target.value);
              if (shown) setStale(true);
            }}
            rows={5}
            spellCheck={false}
            value={customJson}
          />
        ) : null}

        <Switch
          checked={dryRun}
          label="Include --dry-run"
          onChange={(event) => {
            setDryRun(event.target.checked);
            if (shown) setStale(true);
          }}
        />

        <Disclosure title="Yearly, grouping & timezone">
          <div className="flex flex-col gap-3">
            <NumberField
              label="keep-yearly"
              onChange={(event) => {
                setKeepYearly(event.target.value);
                if (shown) setStale(true);
              }}
              placeholder="0"
              value={keepYearly}
            />
            <ChoiceGroup
              choices={[
                { value: "host", label: "host" },
                { value: "paths", label: "paths" },
                { value: "tags", label: "tags" },
              ]}
              label="Group by"
              look="segmented"
              onChange={(value) => {
                if (value === "host" || value === "paths" || value === "tags") {
                  setGroupBy(value);
                  if (shown) setStale(true);
                }
              }}
              value={groupBy}
            />
            <Select
              label="Bucket timezone"
              onChange={(value) => {
                if (value) {
                  setTimezone(value);
                  if (shown) setStale(true);
                }
              }}
              options={TIMEZONES.map((tz) => ({ value: tz.value, label: tz.label }))}
              value={timezone}
            />
            <Switch
              checked={prune}
              label="Include --prune"
              onChange={(event) => {
                setPrune(event.target.checked);
                if (shown) setStale(true);
              }}
            />
          </div>
        </Disclosure>

        <div className="flex items-center gap-2 pt-1">
          <Button className="flex-1" type="submit" variant="primary">
            Simulate
          </Button>
          {dirty || shown ? (
            <Button onClick={reset} size="md" type="button" variant="ghost">
              Reset
            </Button>
          ) : null}
        </div>
      </form>

      <section aria-label="Restic retention simulation" className="min-w-0">
        {stale ? (
          <StatusMessage className="mb-4" tone="neutral">
            Policy changed. Click Simulate to update.
          </StatusMessage>
        ) : null}

        {!shown ? (
          <div className="py-6 @3xl:py-12">
            <EmptyState
              action={
                <Button onClick={applyGfsPreset} size="sm" variant="secondary">
                  Try GFS 7/4/12 on 90 daily backups
                </Button>
              }
              description="Tests keep-last, keep-daily, keep-weekly, keep-monthly, and keep-yearly rules and generates a safe --dry-run command before pruning."
              title="Enter a retention policy to simulate"
            />
          </div>
        ) : shown.error ? (
          <StatusMessage tone="danger">{shown.error}</StatusMessage>
        ) : shown.result?.status === "invalid" ? (
          <StatusMessage tone="danger">{shown.result.issues.join(" ")}</StatusMessage>
        ) : shown.result?.values ? (
          <div className={cx("flex flex-col gap-5 transition-opacity", stale && "opacity-60")}>
            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs text-muted">
                  {shown.result.values.rows.length} snapshots evaluated ·{" "}
                  {shown.result.values.timezone === "snapshot"
                    ? "snapshot offset"
                    : shown.result.values.timezone}
                </span>
                <ActionButton
                  kind="copy"
                  label="Copy report"
                  size="sm"
                  text={() => (shown.result ? formatResticResult(shown.result) : "")}
                  variant="ghost"
                />
              </div>
              <SplitBar
                format={(value) => String(value)}
                label="Snapshot retention split"
                segments={[
                  { label: "Kept", value: shown.result.values.keptCount, tone: "accent" },
                  { label: "Forgotten", value: shown.result.values.prunedCount, tone: "neutral" },
                ]}
              />
            </div>

            {shown.result.values.timezoneWarning ? (
              <StatusMessage tone="warning">{shown.result.values.timezoneWarning}</StatusMessage>
            ) : null}

            <CodeBlock
              code={shown.command}
              highlight={() => true}
              language="bash"
              title="restic command"
              wrap
            />

            <Tabs
              items={[
                {
                  id: "all",
                  label: `All (${shown.result.values.rows.length})`,
                  content: renderSnapshotTable(shown.result.values.rows),
                },
                {
                  id: "kept",
                  label: `Kept (${shown.result.values.keptCount})`,
                  content: renderSnapshotTable(
                    shown.result.values.rows.filter((row) => row.state === "kept"),
                  ),
                },
                {
                  id: "pruned",
                  label: `Forgotten (${shown.result.values.prunedCount})`,
                  content: renderSnapshotTable(
                    shown.result.values.rows.filter((row) => row.state === "pruned"),
                  ),
                },
              ]}
              label="Restic snapshot filter"
            />
          </div>
        ) : null}
      </section>
    </div>
  );
}
