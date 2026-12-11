"use client";

import { type FormEvent, useEffect, useMemo, useRef, useState } from "react";
import { ActionButton } from "@/components/ui/action-button";
import { Button } from "@/components/ui/button";
import { CodeBlock } from "@/components/ui/code-block";
import { DataTable } from "@/components/ui/data-table";
import { Disclosure } from "@/components/ui/disclosure";
import { EmptyState } from "@/components/ui/empty-state";
import { type BadgeTone, DetailList, PrimaryResult, StatusDot } from "@/components/ui/results";
import { Select, type SelectOption } from "@/components/ui/select";
import { StatusMessage } from "@/components/ui/status-message";
import { cx } from "@/components/ui/styles";
import { TextField } from "@/components/ui/text-field";
import { StepTimeline, type StepTimelineItem } from "@/components/ui/timeline";
import {
  DNSSEC_RECORD_TYPES,
  type DnssecRecordType,
  type DnssecSignature,
  type DnssecVerdict,
} from "@/lib/dns/dnssec-types";
import type { NormalizedDnsRecord } from "@/lib/dns/types";
import {
  cleanDnsInput,
  DnsApiError,
  formatInterval,
  postDnsApi,
  syncUrlQuery,
} from "@/lib/dns/ui-helpers";

type EvidenceBucket = {
  responseCode: string | null;
  authenticatedData: boolean | null;
  records: NormalizedDnsRecord[];
  error: string | null;
};

type DnssecResponse = {
  query: { name: string; recordType: DnssecRecordType };
  checkedAt: string;
  durationMs: number;
  verdict: DnssecVerdict;
  explanation: string;
  validation: {
    outcome: string | null;
    steps: Array<{
      zone?: string;
      status?: string;
      detail?: string;
      verdict?: string;
    }>;
  };
  signatures: DnssecSignature[];
  answer: EvidenceBucket;
  chain: Array<{
    zone: string;
    ds: EvidenceBucket | null;
    dnskey: EvidenceBucket;
  }>;
  validator: {
    name: string;
    performedLocalValidation: boolean;
    exitCode: number;
    rawReport: unknown;
  };
};

const recordOptions: SelectOption[] = DNSSEC_RECORD_TYPES.map((type) => ({
  value: type,
  label: type,
}));

const verdictMeta: Record<DnssecVerdict, { label: string; tone: BadgeTone }> = {
  secure: { label: "Valid", tone: "success" },
  insecure: { label: "Unsigned", tone: "warning" },
  bogus: { label: "Broken", tone: "danger" },
  indeterminate: { label: "Indeterminate", tone: "neutral" },
};

const digestLabels: Record<string, string> = {
  "1": "SHA-1 (1)",
  "2": "SHA-256 (2)",
  "4": "SHA-384 (4)",
};

function parseDs(value: string) {
  const parts = value.trim().split(/\s+/);
  if (parts.length < 4) return null;
  return {
    keyTag: parts[0],
    algorithm: parts[1],
    digestType: parts[2],
    digest: parts.slice(3).join(""),
  };
}

function parseDnskeySummary(records: NormalizedDnsRecord[]) {
  let ksk = 0;
  let zsk = 0;
  for (const record of records) {
    const flags = Number.parseInt(record.value.trim().split(/\s+/)[0] ?? "", 10);
    if (flags === 257) ksk += 1;
    else if (flags === 256) zsk += 1;
  }
  const parts = [ksk ? `${ksk} KSK` : null, zsk ? `${zsk} ZSK` : null].filter(Boolean);
  return parts.length ? parts.join(" · ") : `${records.length} keys`;
}

function formatExpiry(sig: DnssecSignature): string {
  if (sig.status === "expired") return "Expired";
  if (sig.status === "not-yet-valid") return "Not yet valid";
  if (sig.secondsRemaining < 86400) return `In ${formatInterval(sig.secondsRemaining)}`;
  const days = Math.floor(sig.secondsRemaining / 86400);
  return `In ${days} ${days === 1 ? "day" : "days"}`;
}

type SigRow = DnssecSignature & { id: string };

export function DnssecCheckerClient() {
  const [name, setName] = useState("");
  const [recordType, setRecordType] = useState<DnssecRecordType>("A");
  const [error, setError] = useState<string | null>(null);
  const [requestError, setRequestError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<DnssecResponse | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  async function runCheck(rawName: string, nextType: DnssecRecordType) {
    let normalizedName = rawName.trim();
    try {
      const normalized = cleanDnsInput(rawName);
      if (normalized.inputKind === "ip") {
        setError("Enter a domain or hostname rather than an IP address.");
        return;
      }
      normalizedName = normalized.normalizedName;
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Enter a valid domain.");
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
      const data = await postDnsApi<DnssecResponse>(
        "/api/dns/dnssec-checker",
        { name: normalizedName, recordType: nextType },
        controller.signal,
      );
      setResult(data);
      syncUrlQuery({
        name: data.query.name,
        type: data.query.recordType === "A" ? null : data.query.recordType,
      });
    } catch (caught) {
      if (controller.signal.aborted) return;
      if (caught instanceof DnsApiError && caught.status === 400) {
        setError(caught.message);
      } else {
        setRequestError(
          caught instanceof Error ? caught.message : "Couldn't complete the DNSSEC check.",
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
    const nextType: DnssecRecordType =
      rawType && (DNSSEC_RECORD_TYPES as readonly string[]).includes(rawType)
        ? (rawType as DnssecRecordType)
        : "A";
    setRecordType(nextType);
    if (initialName) {
      setName(initialName);
      void runCheck(initialName, nextType);
    }
  }, []);

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    void runCheck(name, recordType);
  }

  const derived = useMemo(() => {
    if (!result) return null;
    const leafZone = result.chain[result.chain.length - 1];
    const leafDs = leafZone?.ds?.records[0] ? parseDs(leafZone.ds.records[0].value) : null;
    const earliestSig = result.signatures[0] ?? null;

    const steps: StepTimelineItem[] = result.chain.map((link, index) => {
      const isRoot = link.zone === ".";
      const dsCount = link.ds?.records.length ?? 0;
      const keyCount = link.dnskey.records.length;
      const dsParsed = link.ds?.records[0] ? parseDs(link.ds.records[0].value) : null;

      let statusLabel = "Unsigned";
      let tone: BadgeTone = "neutral";
      if (isRoot) {
        statusLabel = keyCount ? "Anchored" : "Checked";
        tone = keyCount ? "success" : "neutral";
      } else if (result.verdict === "secure" && dsCount > 0 && keyCount > 0) {
        statusLabel = "Verified";
        tone = "success";
      } else if (result.verdict === "bogus" && index === result.chain.length - 1) {
        statusLabel = "Broken";
        tone = "danger";
      } else if (dsCount > 0 && keyCount > 0) {
        statusLabel = "DS + DNSKEY";
        tone = "success";
      } else if (dsCount === 0) {
        statusLabel = "No DS";
        tone = "warning";
      } else {
        statusLabel = "Missing DNSKEY";
        tone = "danger";
      }

      const detailParts: string[] = [];
      if (dsParsed) {
        detailParts.push(
          `DS ${dsParsed.keyTag} (alg ${dsParsed.algorithm}, ${digestLabels[dsParsed.digestType] ?? `digest ${dsParsed.digestType}`})`,
        );
      } else if (!isRoot) {
        detailParts.push("No DS record published in parent");
      }
      if (keyCount > 0) detailParts.push(`DNSKEY: ${parseDnskeySummary(link.dnskey.records)}`);

      return {
        id: `${index}-${link.zone}`,
        step: index + 1,
        tone,
        title: (
          <strong className="font-medium text-fg">{isRoot ? "Root (.)" : `${link.zone}`}</strong>
        ),
        detail: <span className="font-mono text-xs text-muted">{detailParts.join(" · ")}</span>,
        meta: <StatusDot tone={tone}>{statusLabel}</StatusDot>,
      };
    });

    // Final RRSIG / Answer step
    const answerSig = result.signatures.find(
      (sig) => sig.typeCovered.toUpperCase() === result.query.recordType,
    );
    const rrsigTone: BadgeTone =
      result.verdict === "secure" ? "success" : result.verdict === "bogus" ? "danger" : "neutral";
    steps.push({
      id: "answer-rrsig",
      step: steps.length + 1,
      tone: rrsigTone,
      title: (
        <strong className="font-medium text-fg">
          RRSIG ({result.query.recordType} · {result.query.name})
        </strong>
      ),
      detail: (
        <span className="font-mono text-xs text-muted">
          {answerSig
            ? `Key tag ${answerSig.keyTag} · ${answerSig.algorithmName} · expires ${answerSig.expiration.slice(0, 10)}`
            : result.answer.records.length
              ? `${result.answer.records.length} unsigned answer record(s)`
              : `${result.answer.responseCode ?? "No answer"}`}
        </span>
      ),
      meta: (
        <StatusDot tone={rrsigTone}>
          {result.answer.authenticatedData === true
            ? "AD=1"
            : result.verdict === "bogus"
              ? "Invalid"
              : "Unsigned"}
        </StatusDot>
      ),
    });

    const dsLines = result.chain
      .flatMap((link) =>
        (link.ds?.records ?? []).map(
          (record) =>
            `${record.ownerName}. ${record.resolverTtlSeconds ?? 86400} IN DS ${record.value}`,
        ),
      )
      .join("\n");

    const sigRows: SigRow[] = result.signatures.map((sig, index) => ({
      ...sig,
      id: `${sig.ownerName}-${sig.typeCovered}-${sig.keyTag}-${index}`,
    }));

    return { leafDs, earliestSig, steps, dsLines, sigRows };
  }, [result]);

  return (
    <div className="flex flex-col">
      <form
        className="grid gap-3 @xl:grid-cols-[minmax(0,2fr)_10.5rem_auto] @xl:items-start"
        noValidate
        onSubmit={onSubmit}
      >
        <TextField
          autoCapitalize="none"
          autoComplete="off"
          error={error}
          inputMode="url"
          label="Domain"
          name="name"
          onChange={(event) => {
            setName(event.target.value);
            if (error) setError(null);
          }}
          placeholder="cloudflare.com"
          spellCheck={false}
          type="search"
          value={name}
        />
        <Select
          label={
            <>
              Record <span className="font-normal text-faint">optional</span>
            </>
          }
          onChange={(val) => {
            if (val) setRecordType(val as DnssecRecordType);
          }}
          options={recordOptions}
          value={recordType}
        />
        <Button aria-busy={loading} className="@xl:mt-[1.625rem]" type="submit" variant="primary">
          Verify
        </Button>
      </form>

      <section
        aria-busy={loading || undefined}
        aria-label="DNSSEC validation result"
        className="mt-8"
      >
        <StatusMessage
          className={loading || requestError ? "mb-6" : "sr-only"}
          tone={requestError ? "danger" : "neutral"}
        >
          {loading
            ? `Validating DNSSEC chain for ${name}…`
            : (requestError ??
              (result ? `${result.query.name}: DNSSEC ${verdictMeta[result.verdict].label}.` : ""))}
        </StatusMessage>

        {requestError && !result ? (
          <EmptyState
            action={
              <Button onClick={() => void runCheck(name, recordType)} variant="secondary">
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
              "grid gap-10 border-t border-line pt-8 transition-opacity @3xl:grid-cols-[17rem_minmax(0,1fr)] @3xl:gap-12",
              loading && "opacity-50",
            )}
          >
            <div className="flex min-w-0 flex-col gap-5">
              <div className="flex items-center justify-between gap-2">
                <span className="truncate font-mono text-sm font-semibold text-fg">
                  {result.query.name}
                </span>
                <ActionButton
                  kind="share"
                  title={`DNSSEC check for ${result.query.name}`}
                  variant="ghost"
                />
              </div>

              <PrimaryResult
                label="Chain of trust"
                lead={result.explanation}
                tone={verdictMeta[result.verdict].tone}
                value={verdictMeta[result.verdict].label}
              />

              <DetailList
                inline
                items={[
                  {
                    label: "Algorithm",
                    value: derived.earliestSig
                      ? `${derived.earliestSig.algorithmName} (${derived.earliestSig.algorithm})`
                      : derived.leafDs
                        ? `Alg ${derived.leafDs.algorithm}`
                        : "—",
                  },
                  {
                    label: "DS key tag",
                    value: derived.leafDs ? derived.leafDs.keyTag : "None",
                  },
                  {
                    label: "Digest",
                    value: derived.leafDs
                      ? (digestLabels[derived.leafDs.digestType] ?? derived.leafDs.digestType)
                      : "—",
                  },
                  {
                    label: "Soonest RRSIG",
                    value: derived.earliestSig ? formatExpiry(derived.earliestSig) : "—",
                  },
                  { label: "Check time", value: `${result.durationMs} ms` },
                ]}
                mono
              />
            </div>

            <div className="flex min-w-0 flex-col gap-6">
              <StepTimeline steps={derived.steps} />

              {derived.sigRows.length > 0 ? (
                <DataTable
                  columns={[
                    {
                      key: "owner",
                      label: "Signed RRset",
                      render: (row: SigRow) => (
                        <span className="font-mono text-xs">
                          {row.ownerName || "."}{" "}
                          <span className="text-muted">({row.typeCovered})</span>
                        </span>
                      ),
                      value: (row: SigRow) => `${row.ownerName || "."} ${row.typeCovered}`,
                    },
                    {
                      key: "keyTag",
                      label: "Key tag",
                      type: "number",
                      render: (row: SigRow) => (
                        <span className="font-mono text-xs">{row.keyTag}</span>
                      ),
                      value: (row: SigRow) => row.keyTag,
                    },
                    {
                      key: "expiry",
                      label: "Expires",
                      render: (row: SigRow) => (
                        <StatusDot
                          tone={
                            row.status === "valid"
                              ? "success"
                              : row.status === "expired"
                                ? "danger"
                                : "warning"
                          }
                        >
                          {formatExpiry(row)}
                        </StatusDot>
                      ),
                      value: (row: SigRow) => row.secondsRemaining,
                    },
                  ]}
                  label={`DNSSEC signatures for ${result.query.name}`}
                  rowKey="id"
                  rows={derived.sigRows}
                />
              ) : null}

              {derived.dsLines ? (
                <Disclosure title="Published DS records">
                  <CodeBlock code={derived.dsLines} title="DS records in parent zones" />
                </Disclosure>
              ) : null}

              <Disclosure title="Raw validator report">
                <CodeBlock
                  code={JSON.stringify(result.validator.rawReport, null, 2)}
                  language="json"
                  maxHeight="20rem"
                  title={result.validator.name}
                />
              </Disclosure>
            </div>
          </div>
        ) : null}
      </section>
    </div>
  );
}
