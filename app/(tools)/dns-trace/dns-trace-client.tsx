"use client";

import { type FormEvent, useEffect, useMemo, useRef, useState } from "react";
import { ActionButton } from "@/components/ui/action-button";
import { Button } from "@/components/ui/button";
import { CodeBlock } from "@/components/ui/code-block";
import { DataTable } from "@/components/ui/data-table";
import { Disclosure } from "@/components/ui/disclosure";
import { EmptyState } from "@/components/ui/empty-state";
import { type BadgeTone, Stats, StatusDot } from "@/components/ui/results";
import { Select, type SelectOption } from "@/components/ui/select";
import { StatusMessage } from "@/components/ui/status-message";
import { cx } from "@/components/ui/styles";
import { TextField } from "@/components/ui/text-field";
import { StepTimeline, type StepTimelineItem } from "@/components/ui/timeline";
import {
  type DnsTraceRecordType,
  type DnsTraceResponse,
  type DnsTraceStep,
  TRACE_RECORD_TYPES,
} from "@/lib/dns/trace-types";
import type { NormalizedDnsRecord } from "@/lib/dns/types";
import {
  cleanDnsInput,
  DnsApiError,
  formatCompactTtl,
  postDnsApi,
  syncUrlQuery,
} from "@/lib/dns/ui-helpers";

const recordTypeOptions: SelectOption[] = TRACE_RECORD_TYPES.map((type) => ({
  value: type,
  label: type,
}));

function stageHeading(step: DnsTraceStep) {
  if (step.stage === "root") return "Root (.)";
  if (step.stage === "tld") return `TLD (${step.zone})`;
  return `Authoritative (${step.zone})`;
}

function stepTone(step: DnsTraceStep): BadgeTone {
  if (step.outcome === "answer") return "success";
  if (step.outcome === "error") return "danger";
  if (step.outcome === "alias" || step.outcome === "no_answer" || step.outcome === "nxdomain")
    return "warning";
  return "neutral";
}

function stepDetail(step: DnsTraceStep): string {
  if (step.outcome === "referral" && step.nameservers.length) {
    const first = step.nameservers[0];
    const extra = step.nameservers.length > 1 ? ` (+${step.nameservers.length - 1} more)` : "";
    const glue = step.glueRecords.length ? ` · ${step.glueRecords.length} glue` : "";
    return `→ NS ${first}${extra}${glue}`;
  }
  if (step.outcome === "alias" && step.aliasTarget) {
    return `→ CNAME ${step.aliasTarget}`;
  }
  if (step.outcome === "answer" && step.answerRecords.length) {
    const preview = step.answerRecords
      .slice(0, 2)
      .map((record) => `${record.type} ${record.value}`)
      .join(" · ");
    const more = step.answerRecords.length > 2 ? ` (+${step.answerRecords.length - 2} more)` : "";
    const ttl = step.answerRecords[0].resolverTtlSeconds;
    return `${preview}${more}${ttl !== null ? ` · TTL ${formatCompactTtl(ttl)}` : ""}`;
  }
  return step.message;
}

function formatRawTrace(data: DnsTraceResponse): string {
  const lines = [
    `; dig +trace ${data.query.normalizedName} ${data.query.recordType} (${data.durationMs} ms)`,
  ];
  for (const step of data.steps) {
    const server = step.server ? `${step.server.hostname} (${step.server.address})` : "no server";
    const time = step.durationMs !== null ? `${step.durationMs} ms` : "—";
    lines.push(
      `\n;; Hop ${step.sequence}: ${stageHeading(step)} via ${server} · ${step.responseCode ?? "ERR"} · ${time}`,
    );
    if (step.outcome === "referral") {
      for (const ns of step.nameservers) {
        lines.push(`${step.delegatedZone ?? step.zone}.  IN  NS  ${ns}.`);
      }
    } else if (step.answerRecords.length) {
      for (const rec of step.answerRecords) {
        lines.push(
          `${rec.ownerName}.  ${rec.resolverTtlSeconds ?? ""}  IN  ${rec.type}  ${rec.value}`,
        );
      }
    } else {
      lines.push(`; ${step.message}`);
    }
  }
  return lines.join("\n");
}

function outcomeStatus(data: DnsTraceResponse): { label: string; tone: BadgeTone } {
  if (data.outcome === "found") return { label: "Authoritative", tone: "success" };
  if (data.outcome === "no_answer") return { label: "No answer", tone: "warning" };
  if (data.outcome === "nxdomain") return { label: "NXDOMAIN", tone: "warning" };
  return { label: "Failed", tone: "danger" };
}

type FinalRow = NormalizedDnsRecord & { id: string };

export function DnsTraceClient() {
  const [name, setName] = useState("");
  const [recordType, setRecordType] = useState<DnsTraceRecordType>("A");
  const [error, setError] = useState<string | null>(null);
  const [requestError, setRequestError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<DnsTraceResponse | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  async function runTrace(rawName: string, nextType: DnsTraceRecordType) {
    let normalizedName = rawName.trim();
    try {
      const normalized = cleanDnsInput(rawName);
      if (normalized.inputKind === "ip") {
        setError("Enter a domain or hostname rather than an IP address.");
        return;
      }
      normalizedName = normalized.normalizedName;
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Enter a valid hostname.");
      return;
    }

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    setError(null);
    setRequestError(null);
    setName(normalizedName);
    setLoading(true);
    try {
      const data = await postDnsApi<DnsTraceResponse>(
        "/api/dns/trace",
        { name: normalizedName, recordType: nextType },
        controller.signal,
      );
      setResult(data);
      syncUrlQuery({
        name: data.query.normalizedName,
        type: data.query.recordType === "A" ? null : data.query.recordType,
      });
    } catch (caught) {
      if (controller.signal.aborted) return;
      if (caught instanceof DnsApiError && caught.status === 400) {
        setError(caught.message);
      } else {
        setRequestError(
          caught instanceof Error ? caught.message : "Couldn't complete the DNS trace.",
        );
      }
    } finally {
      if (abortRef.current === controller) {
        abortRef.current = null;
        setLoading(false);
      }
    }
  }

  useEffect(() => {
    const params = new URL(window.location.href).searchParams;
    const initialName = params.get("name") ?? params.get("domain");
    const rawType = params.get("type")?.toUpperCase();
    const nextType: DnsTraceRecordType =
      rawType && (TRACE_RECORD_TYPES as readonly string[]).includes(rawType)
        ? (rawType as DnsTraceRecordType)
        : "A";
    setRecordType(nextType);
    if (initialName) {
      setName(initialName);
      void runTrace(initialName, nextType);
    }
  }, []);

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    void runTrace(name, recordType);
  }

  const timelineSteps = useMemo<StepTimelineItem[]>(() => {
    if (!result) return [];
    return result.steps.map((step) => ({
      id: `${step.sequence}-${step.zone}-${step.server?.address ?? "none"}`,
      step: step.sequence,
      tone: stepTone(step),
      title: (
        <span className="flex flex-wrap items-baseline gap-x-2">
          <strong className="font-medium text-fg">{stageHeading(step)}</strong>
          {step.server ? (
            <span className="font-mono text-xs text-muted">
              {step.server.hostname} · {step.server.address}
            </span>
          ) : null}
        </span>
      ),
      detail: (
        <span className="block break-all font-mono text-xs text-muted">
          {stepDetail(step)}
          {step.attempts.length > 0
            ? ` (${step.attempts.length} earlier ${step.attempts.length === 1 ? "retry" : "retries"})`
            : ""}
        </span>
      ),
      meta: step.durationMs !== null ? `${step.durationMs} ms` : (step.responseCode ?? "—"),
    }));
  }, [result]);

  const finalRows = useMemo<FinalRow[]>(
    () =>
      result
        ? result.finalRecords.map((record, index) => ({
            ...record,
            id: `${record.ownerName}-${record.type}-${record.value}-${index}`,
          }))
        : [],
    [result],
  );

  const status = result ? outcomeStatus(result) : null;
  const headlineAnswer = result
    ? result.finalRecords.length
      ? result.finalRecords[0].value
      : result.outcome === "nxdomain"
        ? "NXDOMAIN"
        : result.outcome === "no_answer"
          ? "No answer"
          : "Trace error"
    : null;

  return (
    <div className="flex flex-col">
      <form
        className="grid gap-3 @xl:grid-cols-[minmax(0,2fr)_9rem_auto] @xl:items-start"
        noValidate
        onSubmit={onSubmit}
      >
        <TextField
          autoCapitalize="none"
          autoComplete="off"
          error={error}
          inputMode="url"
          label="Hostname"
          name="name"
          onChange={(event) => {
            setName(event.target.value);
            if (error) setError(null);
          }}
          placeholder="www.stack127.com"
          spellCheck={false}
          type="search"
          value={name}
        />
        <Select
          label="Type"
          onChange={(val) => {
            if (val) setRecordType(val as DnsTraceRecordType);
          }}
          options={recordTypeOptions}
          value={recordType}
        />
        <Button aria-busy={loading} className="@xl:mt-[1.625rem]" type="submit" variant="primary">
          Trace
        </Button>
      </form>

      <section aria-busy={loading || undefined} aria-label="DNS trace result" className="mt-8">
        <StatusMessage
          className={loading || requestError ? "mb-6" : "sr-only"}
          tone={requestError ? "danger" : "neutral"}
        >
          {loading
            ? `Tracing ${name} (${recordType}) from root servers…`
            : (requestError ??
              (result
                ? `Traced ${result.query.normalizedName} in ${result.steps.length} hops (${result.durationMs} ms).`
                : ""))}
        </StatusMessage>

        {requestError && !result ? (
          <EmptyState
            action={
              <Button onClick={() => void runTrace(name, recordType)} variant="secondary">
                Try again
              </Button>
            }
            kind="error"
            title={requestError}
          />
        ) : null}

        {result && status ? (
          <div
            className={cx(
              "flex flex-col gap-6 border-t border-line pt-8 transition-opacity",
              loading && "opacity-50",
            )}
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="font-mono text-sm font-semibold text-fg">
                {result.query.normalizedName} · {result.query.recordType}
                {result.finalName !== result.query.normalizedName ? ` → ${result.finalName}` : ""}
              </span>
              <ActionButton
                kind="share"
                title={`DNS trace for ${result.query.normalizedName}`}
                variant="ghost"
              />
            </div>

            <Stats
              items={[
                {
                  label: "Answer",
                  value: (
                    <span
                      className={cx(
                        "block truncate font-mono text-base",
                        result.outcome === "found" ? "text-accent-text" : "text-fg",
                      )}
                      title={headlineAnswer ?? undefined}
                    >
                      {headlineAnswer}
                    </span>
                  ),
                  note:
                    result.finalRecords.length > 1
                      ? `+${result.finalRecords.length - 1} more`
                      : undefined,
                },
                { label: "Hops", value: result.steps.length },
                {
                  label: "Total time",
                  value: <span className="font-mono text-base">{result.durationMs} ms</span>,
                },
                {
                  label: "Status",
                  value: <StatusDot tone={status.tone}>{status.label}</StatusDot>,
                },
              ]}
            />

            <StepTimeline steps={timelineSteps} />

            {finalRows.length > 1 ? (
              <DataTable
                columns={[
                  {
                    key: "type",
                    label: "Type",
                    render: (row: FinalRow) => (
                      <span className="font-mono font-semibold">{row.type}</span>
                    ),
                    value: (row: FinalRow) => row.type,
                  },
                  {
                    key: "value",
                    label: "Authoritative answer",
                    render: (row: FinalRow) => (
                      <span className="break-all font-mono text-[0.8125rem]">{row.value}</span>
                    ),
                    value: (row: FinalRow) => row.value,
                  },
                  {
                    key: "ttl",
                    label: "TTL",
                    type: "number",
                    render: (row: FinalRow) => (
                      <span className="tabular font-mono text-xs text-muted">
                        {formatCompactTtl(row.resolverTtlSeconds)}
                      </span>
                    ),
                    value: (row: FinalRow) => row.resolverTtlSeconds ?? -1,
                  },
                ]}
                label={`Final authoritative answers for ${result.finalName}`}
                rowKey="id"
                rows={finalRows}
              />
            ) : null}

            {result.warnings.length ? (
              <div className="flex flex-col gap-1.5">
                {result.warnings.map((warning, index) => (
                  <StatusDot key={index} muted tone="warning">
                    {warning}
                  </StatusDot>
                ))}
              </div>
            ) : null}

            <Disclosure title="Raw dig +trace output">
              <CodeBlock
                code={formatRawTrace(result)}
                maxHeight="22rem"
                title={`dig +trace ${result.query.normalizedName} ${result.query.recordType}`}
              />
            </Disclosure>
          </div>
        ) : null}
      </section>
    </div>
  );
}
