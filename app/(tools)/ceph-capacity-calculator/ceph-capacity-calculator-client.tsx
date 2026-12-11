"use client";

import { type FormEvent, useState } from "react";
import { BarList } from "@/components/ui/bars";
import { Button } from "@/components/ui/button";
import { ChoiceGroup } from "@/components/ui/choices";
import { DataTable } from "@/components/ui/data-table";
import { EmptyState } from "@/components/ui/empty-state";
import { NumberField } from "@/components/ui/number-field";
import { RepeatableList } from "@/components/ui/repeatable-list";
import { type BadgeTone, Stats, StatusDot } from "@/components/ui/results";
import { Select } from "@/components/ui/select";
import { StatusMessage } from "@/components/ui/status-message";
import { cx } from "@/components/ui/styles";
import { TextField } from "@/components/ui/text-field";
import {
  type CephCalculationValues,
  calculateCephCapacity,
  type FailureDomain,
  formatBytes,
  formatPercent,
  MAX_ROWS,
  type ProtectionMode,
  parseCapacityBytes,
} from "@/lib/storage/ceph";

type Batch = { id: string; domain: string; count: string; size: string };

type ShownResult = {
  kind: "result";
  values: CephCalculationValues;
  reserveBasisPoints: number;
  failureDomain: FailureDomain;
  mode: ProtectionMode;
};
type Shown = { kind: "error"; messages: string[] } | ShownResult;

type StateRow = {
  id: string;
  state: string;
  survivingRaw: bigint;
  safeUsable: bigint;
  tone: BadgeTone;
  placement: string;
  short: boolean;
};

const DOMAINS: { value: FailureDomain; label: string }[] = [
  { value: "host", label: "host" },
  { value: "rack", label: "rack" },
  { value: "osd", label: "osd" },
  { value: "datacenter", label: "datacenter" },
];

const SAMPLE_BATCHES = ["node-1", "node-2", "node-3", "node-4"].map((domain) => ({
  domain,
  count: "4",
  size: "8",
}));

let nextBatchId = 0;
const newBatch = (domain = "", count = "", size = ""): Batch => {
  nextBatchId += 1;
  return { id: `batch-${nextBatchId}`, domain, count, size };
};

const tb = (bytes: bigint) => formatBytes(bytes, "TB");

function wholeNumber(raw: string): number | null {
  const trimmed = raw.trim();
  return /^\d+$/.test(trimmed) ? Number(trimmed) : null;
}

function reservePoints(raw: string): number | null {
  const match = /^(\d{1,2})(?:\.(\d{1,2}))?$/.exec(raw.trim());
  if (!match) return null;
  return Number(match[1]) * 100 + Number((match[2] ?? "").padEnd(2, "0"));
}

function runCeph(input: {
  mode: ProtectionMode;
  size: string;
  k: string;
  m: string;
  failureDomain: FailureDomain;
  reserve: string;
  batches: Batch[];
}): Shown {
  const messages: string[] = [];
  const reserveBasisPoints = reservePoints(input.reserve);
  if (reserveBasisPoints === null) messages.push("Nearfull reserve: enter 0 to 50 percent.");
  const batches = input.batches.map((batch, index) => {
    const osdCount = wholeNumber(batch.count);
    if (osdCount === null) messages.push(`Batch ${index + 1}: enter a whole OSD count.`);
    let capacityBytes = 0n;
    try {
      capacityBytes = parseCapacityBytes(batch.size, "TB");
    } catch (error) {
      messages.push(
        `Batch ${index + 1}: ${error instanceof Error ? error.message : "Enter an OSD size."}`,
      );
    }
    return { id: batch.id, domain: batch.domain, osdCount: osdCount ?? 0, capacityBytes };
  });
  if (messages.length > 0) return { kind: "error", messages };

  const result = calculateCephCapacity({
    mode: input.mode,
    replicaSize: input.mode === "replicated" ? wholeNumber(input.size) : null,
    k: input.mode === "erasure" ? wholeNumber(input.k) : null,
    m: input.mode === "erasure" ? wholeNumber(input.m) : null,
    failureDomain: input.failureDomain,
    reserveBasisPoints: reserveBasisPoints ?? 0,
    batches,
  });
  if (result.status !== "valid") {
    return {
      kind: "error",
      messages: result.issues.map((issue) => {
        const batch = /^batch-(\d+)/.exec(issue.field);
        return batch ? `Batch ${Number(batch[1]) + 1}: ${issue.message}` : issue.message;
      }),
    };
  }
  return {
    kind: "result",
    values: result.values,
    reserveBasisPoints: reserveBasisPoints ?? 0,
    failureDomain: input.failureDomain,
    mode: input.mode,
  };
}

export function CephCapacityCalculatorClient() {
  const [mode, setMode] = useState<ProtectionMode>("replicated");
  const [size, setSize] = useState("");
  const [k, setK] = useState("");
  const [m, setM] = useState("");
  const [failureDomain, setFailureDomain] = useState<FailureDomain>("host");
  const [reserve, setReserve] = useState("");
  const [batches, setBatches] = useState<Batch[]>([newBatch()]);
  const [shown, setShown] = useState<Shown | null>(null);
  const [stale, setStale] = useState(false);

  const dirty =
    [size, k, m, reserve].some((value) => value.trim() !== "") ||
    batches.length > 1 ||
    batches.some((batch) => batch.domain.trim() || batch.count.trim() || batch.size.trim());

  function markStale() {
    if (shown) setStale(true);
  }

  function plan(overrides?: {
    mode: ProtectionMode;
    size: string;
    reserve: string;
    failureDomain: FailureDomain;
    batches: Batch[];
  }) {
    setShown(
      runCeph({
        mode: overrides?.mode ?? mode,
        size: overrides?.size ?? size,
        k,
        m,
        failureDomain: overrides?.failureDomain ?? failureDomain,
        reserve: overrides?.reserve ?? reserve,
        batches: overrides?.batches ?? batches,
      }),
    );
    setStale(false);
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    plan();
  }

  function trySample() {
    const nextBatches = SAMPLE_BATCHES.map((row) => newBatch(row.domain, row.count, row.size));
    setMode("replicated");
    setSize("3");
    setFailureDomain("host");
    setReserve("15");
    setBatches(nextBatches);
    plan({
      mode: "replicated",
      size: "3",
      reserve: "15",
      failureDomain: "host",
      batches: nextBatches,
    });
  }

  function reset() {
    setMode("replicated");
    setSize("");
    setK("");
    setM("");
    setFailureDomain("host");
    setReserve("");
    setBatches([newBatch()]);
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
            { value: "replicated", label: "Replicated" },
            { value: "erasure", label: "Erasure k+m" },
          ]}
          label="Protection"
          look="segmented"
          onChange={(value) => {
            if (value === "replicated" || value === "erasure") {
              setMode(value);
              markStale();
            }
          }}
          value={mode}
        />

        <div className="grid grid-cols-2 gap-2.5">
          {mode === "replicated" ? (
            <NumberField
              inputMode="numeric"
              label="Size"
              onChange={(event) => {
                setSize(event.target.value);
                markStale();
              }}
              placeholder="3"
              unit="×"
              value={size}
            />
          ) : (
            <div className="grid grid-cols-2 gap-2">
              <NumberField
                inputMode="numeric"
                label="k"
                onChange={(event) => {
                  setK(event.target.value);
                  markStale();
                }}
                placeholder="4"
                value={k}
              />
              <NumberField
                inputMode="numeric"
                label="m"
                onChange={(event) => {
                  setM(event.target.value);
                  markStale();
                }}
                placeholder="2"
                value={m}
              />
            </div>
          )}
          <Select
            label="Failure domain"
            onChange={(value) => {
              if (
                value === "host" ||
                value === "rack" ||
                value === "osd" ||
                value === "datacenter"
              ) {
                setFailureDomain(value);
                markStale();
              }
            }}
            options={DOMAINS}
            value={failureDomain}
          />
        </div>

        <NumberField
          hint="Ceph warns at 85% full, so 15% is the usual reserve."
          label="Nearfull reserve"
          onChange={(event) => {
            setReserve(event.target.value);
            markStale();
          }}
          placeholder="15"
          unit="%"
          value={reserve}
        />

        <div className="flex flex-col gap-2">
          <span className="text-sm font-medium text-fg">OSD batches ({batches.length})</span>
          <RepeatableList
            addLabel="Add batch"
            itemKey={(batch) => batch.id}
            items={batches}
            label="OSD batches"
            max={MAX_ROWS}
            min={1}
            newItem={() => newBatch()}
            onChange={(next) => {
              setBatches(next);
              markStale();
            }}
            renderItem={(batch, index, update) => (
              <div className="grid grid-cols-[minmax(0,1.3fr)_minmax(0,0.8fr)_minmax(0,1fr)] gap-2">
                <TextField
                  autoCapitalize="off"
                  autoComplete="off"
                  label={failureDomain === "osd" ? "Label" : failureDomain}
                  onChange={(event) => update({ ...batch, domain: event.target.value })}
                  placeholder={`node-${index + 1}`}
                  spellCheck={false}
                  value={batch.domain}
                />
                <NumberField
                  inputMode="numeric"
                  label="OSDs"
                  onChange={(event) => update({ ...batch, count: event.target.value })}
                  placeholder="4"
                  value={batch.count}
                />
                <NumberField
                  label="Size"
                  onChange={(event) => update({ ...batch, size: event.target.value })}
                  placeholder="8"
                  unit="TB"
                  value={batch.size}
                />
              </div>
            )}
          />
        </div>

        <div className="flex items-center gap-2 pt-1">
          <Button className="flex-1" type="submit" variant="primary">
            Plan cluster
          </Button>
          {dirty || shown ? (
            <Button onClick={reset} size="md" type="button" variant="ghost">
              Reset
            </Button>
          ) : null}
        </div>
      </form>

      <section aria-label="Ceph capacity result" className="min-w-0">
        {stale ? (
          <StatusMessage className="mb-4" tone="neutral">
            Cluster changed. Click Plan cluster to update.
          </StatusMessage>
        ) : null}

        {!shown ? (
          <div className="py-6 @3xl:py-12">
            <EmptyState
              action={
                <Button onClick={trySample} size="sm" variant="secondary">
                  Try 4 hosts × 4 × 8 TB at size 3
                </Button>
              }
              description="Shows the safe fill target under nearfull, and whether the cluster can heal after losing its largest host."
              title="Add OSD batches to size a Ceph pool"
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
          <CephResult shown={shown} stale={stale} />
        )}
      </section>
    </div>
  );
}

function CephResult({ shown, stale }: { shown: ShownResult; stale: boolean }) {
  const { values, reserveBasisPoints, failureDomain } = shown;
  const keep = BigInt(10_000 - reserveBasisPoints);
  const loss = values.largestDomainLoss;
  const lossSafe = (loss.modeledUsableBytes * keep) / 10_000n;
  const fillPercent = (10_000 - reserveBasisPoints) / 100;
  const extra = values.distinctDomains - values.requiredDomains;
  const { dataShards, totalShards } = values.protectionRatio;
  const plural = (n: number) => `${failureDomain}${n === 1 ? "" : "s"}`;

  const rows: StateRow[] = [
    {
      id: "healthy",
      state: `All ${values.distinctDomains} ${plural(values.distinctDomains)} online`,
      survivingRaw: values.rawBytes,
      safeUsable: values.targetBytes,
      tone: extra > 0 ? "success" : "warning",
      placement:
        extra > 0
          ? `Extra headroom (+${extra})`
          : `Minimum met (${values.distinctDomains}/${values.requiredDomains})`,
      short: false,
    },
    {
      id: "largest-down",
      state: `Largest ${failureDomain} down (${loss.domainLabel})`,
      survivingRaw: loss.survivingRawBytes,
      safeUsable: lossSafe,
      tone:
        loss.remainingDomains > loss.requiredDomains
          ? "success"
          : loss.remainingDomains === loss.requiredDomains
            ? "warning"
            : "danger",
      placement:
        loss.remainingDomains >= loss.requiredDomains
          ? `${loss.remainingDomains > loss.requiredDomains ? "Re-heals" : "Minimum met"} (${loss.remainingDomains}/${loss.requiredDomains})`
          : `Degraded (${loss.remainingDomains}/${loss.requiredDomains})`,
      short: lossSafe < values.targetBytes,
    },
  ];

  return (
    <div className={cx("flex flex-col gap-5 transition-opacity", stale && "opacity-60")}>
      <Stats
        items={[
          {
            label: `Safe target (${fillPercent}%)`,
            value: <span className="text-accent-text">{tb(values.targetBytes)}</span>,
            note: formatBytes(values.targetBytes, "TiB"),
          },
          {
            label: "Modeled usable",
            value: tb(values.modeledUsableBytes),
            note:
              shown.mode === "replicated"
                ? `${tb(values.rawBytes)} ÷ ${totalShards}`
                : `${tb(values.rawBytes)} × ${dataShards}/${totalShards}`,
          },
          {
            label: "Domains",
            value: (
              <span className={extra > 0 ? "text-success" : "text-warning"}>
                {values.distinctDomains} / {values.requiredDomains} req
              </span>
            ),
            note: `${values.osdCount} OSDs`,
          },
          {
            label: "Net efficiency",
            value: formatPercent(values.targetBytes, values.rawBytes),
            note: "Safe target ÷ raw",
          },
        ]}
        minWidth="8rem"
      />

      <DataTable
        columns={[
          { key: "state", label: "State" },
          {
            key: "survivingRaw",
            label: "Surviving raw",
            type: "number",
            value: (row: StateRow) => Number(row.survivingRaw),
            render: (row: StateRow) => tb(row.survivingRaw),
          },
          {
            key: "safeUsable",
            label: "Safe usable",
            type: "number",
            value: (row: StateRow) => Number(row.safeUsable),
            render: (row: StateRow) => (
              <span className={row.short ? "text-warning" : undefined}>{tb(row.safeUsable)}</span>
            ),
          },
          {
            key: "placement",
            label: "CRUSH placement",
            render: (row: StateRow) => <StatusDot tone={row.tone}>{row.placement}</StatusDot>,
          },
        ]}
        label="Ceph capacity healthy and with the largest failure domain down"
        rowKey="id"
        rows={rows}
      />

      {loss.placementStatus === "degraded-placement" ? (
        <StatusMessage tone="danger">
          Losing {loss.domainLabel} leaves {loss.remainingDomains} {plural(loss.remainingDomains)}{" "}
          for {loss.requiredDomains} copies or chunks. Placement groups stay degraded until it
          returns.
        </StatusMessage>
      ) : lossSafe < values.targetBytes ? (
        <StatusMessage tone="warning">
          Filled to {tb(values.targetBytes)}, losing {loss.domainLabel} leaves {tb(lossSafe)} below
          nearfull. Recovery would push OSDs past {fillPercent}%.
        </StatusMessage>
      ) : null}

      <div className="flex flex-col gap-2">
        <span className="text-sm text-muted">Raw by {failureDomain}</span>
        <BarList
          rows={values.domains.map((domain) => ({
            label: (
              <span className="font-mono text-xs">
                {domain.label} ({domain.osdCount} OSD{domain.osdCount === 1 ? "" : "s"})
              </span>
            ),
            value: Number(domain.rawBytes),
            display: `${tb(domain.rawBytes)} · ${formatPercent(domain.rawBytes, values.rawBytes)}`,
          }))}
        />
      </div>
    </div>
  );
}
