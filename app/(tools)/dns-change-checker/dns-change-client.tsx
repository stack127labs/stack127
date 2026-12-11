"use client";

import { type FormEvent, useEffect, useMemo, useRef, useState } from "react";
import { ActionButton } from "@/components/ui/action-button";
import { Button } from "@/components/ui/button";
import { CodeBlock } from "@/components/ui/code-block";
import { DataTable } from "@/components/ui/data-table";
import { Disclosure } from "@/components/ui/disclosure";
import { EmptyState } from "@/components/ui/empty-state";
import { SplitBar } from "@/components/ui/meter";
import { type BadgeTone, PrimaryResult, StatusDot } from "@/components/ui/results";
import { Select, type SelectOption } from "@/components/ui/select";
import { StatusMessage } from "@/components/ui/status-message";
import { cx } from "@/components/ui/styles";
import { TextField } from "@/components/ui/text-field";
import { csvFromRows, groupDnsSources } from "@/lib/dns/diagnostic-presentation";
import {
  CHANGE_RECORD_TYPES,
  type ChangeRecordType,
  type DnsSourceAnswer,
} from "@/lib/dns/diagnostic-types";
import type { checkDnsChange } from "@/lib/dns/diagnostics";
import {
  cleanDnsInput,
  DnsApiError,
  formatCompactTtl,
  postDnsApi,
  syncUrlQuery,
} from "@/lib/dns/ui-helpers";

type DnsChangeResponse = Awaited<ReturnType<typeof checkDnsChange>>;

const typeOptions: SelectOption[] = CHANGE_RECORD_TYPES.map((type) => ({
  value: type,
  label: type,
}));

function normalizedRecordKey(records: DnsSourceAnswer["records"]) {
  return records
    .map(
      (record) =>
        `${record.ownerName}|${record.type}|${record.value.trim().replace(/\.$/, "").toLowerCase()}`,
    )
    .sort()
    .join("\n");
}

function sourceMatchesAuth(
  responseCode: string | null,
  records: DnsSourceAnswer["records"],
  authResponseCode: string | null,
  authRecordKey: string | null,
  authIsExternalCname: boolean,
  authOwnerNames: Set<string>,
) {
  if (authRecordKey === null) return false;
  if ((responseCode ?? "unknown") !== (authResponseCode ?? "unknown")) return false;
  if (normalizedRecordKey(records) === authRecordKey) return true;
  if (!authIsExternalCname) return false;
  const cnameAtOwner = records.filter(
    (record) => record.type === "CNAME" && authOwnerNames.has(record.ownerName),
  );
  return cnameAtOwner.length > 0 && normalizedRecordKey(cnameAtOwner) === authRecordKey;
}

function ttlSummary(sources: DnsSourceAnswer[]): string {
  const ttls = sources
    .flatMap((source) => source.records.map((record) => record.resolverTtlSeconds))
    .filter((ttl): ttl is number => ttl !== null && Number.isFinite(ttl));
  if (!ttls.length) return "—";
  const min = Math.min(...ttls);
  const max = Math.max(...ttls);
  if (min === max) return formatCompactTtl(min);
  return `${formatCompactTtl(min)} – ${formatCompactTtl(max)}`;
}

function answerSummary(
  records: DnsSourceAnswer["records"],
  responseCode: string | null,
  error: string | null,
) {
  if (error) return error;
  if (!records.length) return responseCode ? `${responseCode} (no records)` : "No records";
  return records.map((record) => record.value).join(", ");
}

type ChangeRow = {
  id: string;
  sourceName: string;
  sourceSub: string | null;
  statusLabel: string;
  statusTone: BadgeTone;
  statusMuted: boolean;
  answer: string;
  ttl: string;
};

export function DnsChangeClient() {
  const [name, setName] = useState("");
  const [recordType, setRecordType] = useState<ChangeRecordType>("A");
  const [expected, setExpected] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [requestError, setRequestError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<DnsChangeResponse | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  async function runCheck(rawName: string, nextType: ChangeRecordType, rawExpected: string) {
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
    const trimmedExpected = rawExpected.trim();
    try {
      const data = await postDnsApi<DnsChangeResponse>(
        "/api/dns/change-checker",
        {
          name: normalizedName,
          recordType: nextType,
          ...(trimmedExpected ? { expectedAnswer: trimmedExpected } : {}),
        },
        controller.signal,
      );
      setResult(data);
      syncUrlQuery({
        name: data.query.name,
        type: data.query.recordType === "A" ? null : data.query.recordType,
        expected: data.query.expectedAnswer,
      });
    } catch (caught) {
      if (controller.signal.aborted) return;
      if (caught instanceof DnsApiError && caught.status === 400) {
        setError(caught.message);
      } else {
        setRequestError(
          caught instanceof Error ? caught.message : "Couldn't complete the DNS change check.",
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
    const initialExpected = params.get("expected") ?? "";
    const nextType: ChangeRecordType =
      rawType && (CHANGE_RECORD_TYPES as readonly string[]).includes(rawType)
        ? (rawType as ChangeRecordType)
        : "A";
    setRecordType(nextType);
    if (initialExpected) setExpected(initialExpected);
    if (initialName) {
      setName(initialName);
      void runCheck(initialName, nextType, initialExpected);
    }
  }, []);

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    void runCheck(name, recordType, expected);
  }

  const derived = useMemo(() => {
    if (!result) return null;
    const authGroups = groupDnsSources(result.authoritative);
    const resolverGroups = groupDnsSources(result.resolvers);

    // Majority authoritative signature matching server summarizeDnsChangeAgreement (NOERROR + AA first).
    const usableAuth = result.authoritative.filter(
      (source) =>
        source.responseCode === "NOERROR" && source.authoritative === true && !source.error,
    );
    const authCandidates = usableAuth.length
      ? usableAuth
      : result.authoritative.filter((source) => !source.error);
    const sigCounts = new Map<string, { count: number; source: DnsSourceAnswer }>();
    for (const source of authCandidates) {
      const sig = `${source.responseCode ?? "unknown"}|${normalizedRecordKey(source.records)}`;
      const prev = sigCounts.get(sig);
      if (prev) prev.count += 1;
      else sigCounts.set(sig, { count: 1, source });
    }
    const bestAuth = [...sigCounts.entries()].sort((a, b) => b[1].count - a[1].count)[0];
    const authSource = bestAuth?.[1].source ?? null;
    const authRecordKey = authSource ? normalizedRecordKey(authSource.records) : null;
    const authResponseCode = authSource?.responseCode ?? null;
    const authIsExternalCname = Boolean(
      authSource &&
        authSource.records.length > 0 &&
        authSource.records.every((record) => record.type === "CNAME"),
    );
    const authOwnerNames = new Set(authSource?.records.map((record) => record.ownerName) ?? []);
    const authLeadValue = authSource
      ? answerSummary(authSource.records, authSource.responseCode, null)
      : "Unreachable";

    const expectedSet = result.summary.expectedAnswerMatches
      ? new Set(result.summary.expectedAnswerMatches)
      : null;

    let synced = 0;
    let cached = 0;
    let errored = 0;
    let maxStaleTtl: number | null = null;

    for (const resolver of result.resolvers) {
      if (resolver.error) {
        errored += 1;
        continue;
      }
      const matches = expectedSet
        ? expectedSet.has(resolver.id)
        : sourceMatchesAuth(
            resolver.responseCode,
            resolver.records,
            authResponseCode,
            authRecordKey,
            authIsExternalCname,
            authOwnerNames,
          );
      if (matches) {
        synced += 1;
      } else {
        cached += 1;
        for (const record of resolver.records) {
          if (record.resolverTtlSeconds !== null) {
            maxStaleTtl =
              maxStaleTtl === null
                ? record.resolverTtlSeconds
                : Math.max(maxStaleTtl, record.resolverTtlSeconds);
          }
        }
      }
    }

    const rows: ChangeRow[] = [];
    authGroups.forEach((group, index) => {
      const hosts = [...new Set(group.sources.map((source) => source.label))];
      const allMatchExpected =
        expectedSet && group.sources.every((source) => expectedSet.has(source.id));
      rows.push({
        id: `auth-${index}`,
        sourceName: index === 0 ? "Authoritative NS" : "Authoritative NS (diverged)",
        sourceSub: hosts.join(", "),
        statusLabel: group.error
          ? "No reply"
          : expectedSet
            ? allMatchExpected
              ? "Matches target"
              : "Differs"
            : index === 0
              ? "Source"
              : "Mismatch",
        statusTone: group.error
          ? "danger"
          : expectedSet
            ? allMatchExpected
              ? "success"
              : "warning"
            : index === 0
              ? "accent"
              : "warning",
        statusMuted: Boolean(group.error),
        answer: answerSummary(group.records, group.responseCode, group.error),
        ttl: ttlSummary(group.sources),
      });
    });

    resolverGroups.forEach((group, index) => {
      const labels = group.sources.map((source) => source.label);
      const matches = group.error
        ? false
        : expectedSet
          ? group.sources.every((source) => expectedSet.has(source.id))
          : sourceMatchesAuth(
              group.responseCode,
              group.records,
              authResponseCode,
              authRecordKey,
              authIsExternalCname,
              authOwnerNames,
            );
      rows.push({
        id: `res-${index}`,
        sourceName: labels.join(", "),
        sourceSub: null,
        statusLabel: group.error ? "No reply" : matches ? "Match" : "Cached",
        statusTone: group.error ? "danger" : matches ? "success" : "warning",
        statusMuted: !matches,
        answer: answerSummary(group.records, group.responseCode, group.error),
        ttl: ttlSummary(group.sources),
      });
    });

    return { synced, cached, errored, maxStaleTtl, authLeadValue, rows };
  }, [result]);

  function exportCsv() {
    if (!result) return "";
    return csvFromRows([
      ["Source", "Kind", "Response", "Records", "TTLs", "Error"],
      ...[...result.authoritative, ...result.resolvers].map((source) => [
        source.label,
        source.kind,
        source.responseCode ?? "",
        source.records.map((record) => record.value).join(" | "),
        source.records.map((record) => record.resolverTtlSeconds ?? "").join(" | "),
        source.error ?? "",
      ]),
    ]);
  }

  return (
    <div className="flex flex-col">
      <form
        className="grid gap-3 @2xl:grid-cols-[minmax(0,2fr)_8rem_minmax(0,1.4fr)_auto] @2xl:items-start"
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
          placeholder="stack127.com"
          spellCheck={false}
          type="search"
          value={name}
        />
        <Select
          label="Type"
          onChange={(val) => {
            if (val) setRecordType(val as ChangeRecordType);
          }}
          options={typeOptions}
          value={recordType}
        />
        <TextField
          autoCapitalize="none"
          autoComplete="off"
          label={
            <>
              Expected value <span className="font-normal text-faint">optional</span>
            </>
          }
          name="expected"
          onChange={(event) => setExpected(event.target.value)}
          placeholder="e.g. 203.0.113.42"
          spellCheck={false}
          value={expected}
        />
        <Button aria-busy={loading} className="@2xl:mt-[1.625rem]" type="submit" variant="primary">
          Check
        </Button>
      </form>

      <section
        aria-busy={loading || undefined}
        aria-label="DNS propagation result"
        className="mt-8"
      >
        <StatusMessage
          className={loading || requestError ? "mb-6" : "sr-only"}
          tone={requestError ? "danger" : "neutral"}
        >
          {loading
            ? `Checking ${name} (${recordType}) across authoritative servers and 7 public resolvers…`
            : (requestError ??
              (result && derived
                ? `${derived.synced} of ${result.summary.totalResolvers} public resolvers match for ${result.query.name}.`
                : ""))}
        </StatusMessage>

        {requestError && !result ? (
          <EmptyState
            action={
              <Button onClick={() => void runCheck(name, recordType, expected)} variant="secondary">
                Try again
              </Button>
            }
            kind="error"
            title={requestError}
          />
        ) : null}

        {result && derived ? (
          <div
            className={cx(
              "flex flex-col gap-6 border-t border-line pt-8 transition-opacity",
              loading && "opacity-50",
            )}
          >
            <div className="flex flex-wrap items-baseline justify-between gap-4">
              <div className="flex flex-wrap items-baseline gap-x-8 gap-y-4">
                <PrimaryResult
                  label={
                    result.query.expectedAnswer ? "Resolvers matching target" : "Resolvers synced"
                  }
                  tone={
                    derived.synced === result.summary.totalResolvers
                      ? "accent"
                      : derived.synced > 0
                        ? "warning"
                        : "danger"
                  }
                  value={`${derived.synced} / ${result.summary.totalResolvers}`}
                />
                <div className="min-w-0 max-w-sm">
                  <p className="text-xs text-muted">Authoritative ({result.zone})</p>
                  <p
                    className="tabular truncate font-mono text-lg font-semibold text-fg"
                    title={derived.authLeadValue}
                  >
                    {derived.authLeadValue}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-muted">Cache clears in</p>
                  <p className="tabular font-mono text-lg font-semibold text-fg">
                    {derived.cached === 0
                      ? "Synced now"
                      : derived.maxStaleTtl !== null
                        ? `≤ ${formatCompactTtl(derived.maxStaleTtl)}`
                        : "TTL unknown"}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <Button
                  disabled={loading}
                  onClick={() =>
                    void runCheck(result.query.name, result.query.recordType, expected)
                  }
                  size="sm"
                  variant="secondary"
                >
                  Recheck
                </Button>
                <ActionButton
                  data={exportCsv}
                  filename={`${result.query.name}-${result.query.recordType}-propagation.csv`}
                  kind="download"
                  label="CSV"
                  type="text/csv;charset=utf-8"
                  variant="ghost"
                />
                <ActionButton
                  kind="share"
                  title={`DNS propagation for ${result.query.name}`}
                  variant="ghost"
                />
              </div>
            </div>

            {!result.summary.authoritativeServersAgree ? (
              <StatusDot tone="warning">
                Authoritative nameservers returned differing answers — check zone sync before
                waiting on caches.
              </StatusDot>
            ) : null}

            <SplitBar
              format={(value) => String(value)}
              label="Public resolver agreement"
              segments={[
                ...(derived.synced > 0
                  ? [{ label: "Synced", value: derived.synced, tone: "data-1" as const }]
                  : []),
                ...(derived.cached > 0
                  ? [{ label: "Cached", value: derived.cached, tone: "data-4" as const }]
                  : []),
                ...(derived.errored > 0
                  ? [{ label: "No reply", value: derived.errored, tone: "data-5" as const }]
                  : []),
              ]}
            />

            <DataTable
              columns={[
                {
                  key: "source",
                  label: "Resolver",
                  render: (row: ChangeRow) => (
                    <div className="min-w-0">
                      <span className="font-medium text-fg">{row.sourceName}</span>
                      {row.sourceSub ? (
                        <span className="mt-0.5 block break-all font-mono text-xs text-muted">
                          {row.sourceSub}
                        </span>
                      ) : null}
                    </div>
                  ),
                  value: (row: ChangeRow) => row.sourceName,
                },
                {
                  key: "status",
                  label: "Status",
                  render: (row: ChangeRow) => (
                    <StatusDot muted={row.statusMuted} tone={row.statusTone}>
                      {row.statusLabel}
                    </StatusDot>
                  ),
                  value: (row: ChangeRow) => row.statusLabel,
                },
                {
                  key: "answer",
                  label: "Answer",
                  render: (row: ChangeRow) => (
                    <span
                      className={cx(
                        "block break-all font-mono text-[0.8125rem]",
                        row.statusMuted ? "text-muted" : "text-fg",
                      )}
                    >
                      {row.answer}
                    </span>
                  ),
                  value: (row: ChangeRow) => row.answer,
                },
                {
                  key: "ttl",
                  label: "TTL left",
                  type: "number",
                  render: (row: ChangeRow) => (
                    <span className="tabular font-mono text-xs whitespace-nowrap text-muted">
                      {row.ttl}
                    </span>
                  ),
                  value: (row: ChangeRow) => row.ttl,
                },
              ]}
              label={`DNS propagation results for ${result.query.name}`}
              rowKey="id"
              rows={derived.rows}
            />

            <Disclosure title="Raw resolver JSON">
              <CodeBlock
                code={JSON.stringify(result, null, 2)}
                language="json"
                maxHeight="20rem"
                title="Raw propagation response"
              />
            </Disclosure>
          </div>
        ) : null}
      </section>
    </div>
  );
}
