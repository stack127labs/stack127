"use client";

import { type FormEvent, useEffect, useMemo, useRef, useState } from "react";
import { ActionButton } from "@/components/ui/action-button";
import { Button } from "@/components/ui/button";
import { ChoiceGroup, Switch } from "@/components/ui/choices";
import { CodeBlock } from "@/components/ui/code-block";
import { DataTable } from "@/components/ui/data-table";
import { Disclosure } from "@/components/ui/disclosure";
import { EmptyState } from "@/components/ui/empty-state";
import { type BadgeTone, DetailList, PrimaryResult, StatusDot } from "@/components/ui/results";
import { Select, type SelectOption } from "@/components/ui/select";
import { StatusMessage } from "@/components/ui/status-message";
import { cx } from "@/components/ui/styles";
import { Tabs } from "@/components/ui/tabs";
import { TextField } from "@/components/ui/text-field";
import type { CaaRecord } from "@/lib/dns/diagnostic-types";
import {
  cleanDnsInput,
  DnsApiError,
  formatCompactTtl,
  postDnsApi,
  syncUrlQuery,
} from "@/lib/dns/ui-helpers";

type CaaPolicySummary = {
  unrestricted: boolean;
  denied: boolean;
  issuers: string[];
};

type CaaResponse = {
  query: { inputName: string };
  checkedAt: string;
  durationMs: number;
  status: "policy_found" | "no_policy" | "undetermined";
  effectiveName: string | null;
  levels: Array<{
    name: string;
    searchReason: "requested" | "alias" | "parent";
    responseCode: string | null;
    records: CaaRecord[];
    aliasTarget: string | null;
    error: string | null;
  }>;
  records: CaaRecord[];
  normal: CaaPolicySummary;
  wildcard: CaaPolicySummary;
  usesIssueForWildcard: boolean;
  iodef: Array<{ value: string; validUrl: boolean }>;
  unknownCriticalTags: string[];
  malformedRecords: number;
  error: string | null;
};

const CA_PRESETS = [
  { id: "letsencrypt.org", label: "Let's Encrypt", aliases: ["letsencrypt.org"] },
  { id: "pki.goog", label: "Google Trust Services", aliases: ["pki.goog"] },
  {
    id: "digicert.com",
    label: "DigiCert",
    aliases: ["digicert.com", "symantec.com", "geotrust.com", "rapidssl.com", "thawte.com"],
  },
  { id: "sectigo.com", label: "Sectigo / ZeroSSL", aliases: ["sectigo.com", "comodoca.com"] },
  {
    id: "amazon.com",
    label: "Amazon Trust (ACM)",
    aliases: ["amazon.com", "amazontrust.com", "awstrust.com", "amazonaws.com"],
  },
  { id: "ssl.com", label: "SSL.com", aliases: ["ssl.com"] },
] as const;

const testCaOptions: SelectOption[] = [
  { value: "", label: "Any CA" },
  ...CA_PRESETS.map((ca) => ({ value: ca.id, label: ca.label })),
];

type CaaRow = CaaRecord & { id: string };

function caAllowed(policy: CaaPolicySummary, aliases: readonly string[]): boolean {
  if (policy.unrestricted) return true;
  if (policy.denied) return false;
  return aliases.some((alias) => policy.issuers.includes(alias.toLowerCase()));
}

function CheckDomainTab() {
  const [name, setName] = useState("");
  const [testCa, setTestCa] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [requestError, setRequestError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<CaaResponse | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  async function runCheck(rawName: string) {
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
      const data = await postDnsApi<CaaResponse>(
        "/api/dns/caa-checker",
        { name: normalizedName },
        controller.signal,
      );
      setResult(data);
      syncUrlQuery({ name: data.query.inputName });
    } catch (caught) {
      if (controller.signal.aborted) return;
      if (caught instanceof DnsApiError && caught.status === 400) {
        setError(caught.message);
      } else {
        setRequestError(
          caught instanceof Error ? caught.message : "Couldn't complete the CAA check.",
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
    if (initialName) {
      setName(initialName);
      void runCheck(initialName);
    }
  }, []);

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    void runCheck(name);
  }

  const rows = useMemo<CaaRow[]>(
    () =>
      result
        ? result.records.map((record, index) => ({
            ...record,
            id: `${record.ownerName}-${record.tag}-${record.value}-${index}`,
          }))
        : [],
    [result],
  );

  const policyHeadline = useMemo<{ label: string; tone: BadgeTone; lead: string } | null>(() => {
    if (!result) return null;
    if (result.status === "undetermined") {
      return {
        label: "Undetermined",
        tone: "danger",
        lead: result.error ?? "Lookup failed before finding an effective policy.",
      };
    }
    if (result.status === "no_policy") {
      return {
        label: "Open (any CA)",
        tone: "warning",
        lead: "No CAA records found on this hostname or any parent zone.",
      };
    }
    if (result.normal.unrestricted && result.wildcard.unrestricted) {
      return {
        label: "Open (any CA)",
        tone: "warning",
        lead: "CAA records exist, but none restrict certificate issuance (no issue or issuewild rules).",
      };
    }
    if (result.normal.unrestricted) {
      return {
        label: "Partly open",
        tone: "warning",
        lead: "Wildcard issuance is restricted, but any CA can still issue standard certificates.",
      };
    }
    if (result.wildcard.unrestricted) {
      return {
        label: "Partly open",
        tone: "warning",
        lead: "Standard issuance is restricted, but any CA can still issue wildcard certificates.",
      };
    }
    if (result.normal.denied && result.wildcard.denied) {
      return {
        label: "Issuance blocked",
        tone: "warning",
        lead: "Explicitly denies certificate issuance by all CAs.",
      };
    }
    return {
      label: "Restricted",
      tone: "success",
      lead: `${result.records.length} CAA ${result.records.length === 1 ? "rule" : "rules"} active.`,
    };
  }, [result]);

  const testedPreset = CA_PRESETS.find((ca) => ca.id === testCa);

  return (
    <div className="flex flex-col">
      <form
        className="grid gap-3 @2xl:grid-cols-[minmax(0,2fr)_13rem_auto] @2xl:items-start"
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
          label={
            <>
              Test CA <span className="font-normal text-faint">optional</span>
            </>
          }
          onChange={(val) => setTestCa(val ?? "")}
          options={testCaOptions}
          value={testCa}
        />
        <Button aria-busy={loading} className="@2xl:mt-[1.625rem]" type="submit" variant="primary">
          Check
        </Button>
      </form>

      <section aria-busy={loading || undefined} aria-label="CAA policy result" className="mt-8">
        <StatusMessage
          className={loading || requestError ? "mb-6" : "sr-only"}
          tone={requestError ? "danger" : "neutral"}
        >
          {loading
            ? `Checking CAA inheritance for ${name}…`
            : (requestError ??
              (result && policyHeadline
                ? `${result.query.inputName}: ${policyHeadline.label}.`
                : ""))}
        </StatusMessage>

        {requestError && !result ? (
          <EmptyState
            action={
              <Button onClick={() => void runCheck(name)} variant="secondary">
                Try again
              </Button>
            }
            kind="error"
            title={requestError}
          />
        ) : null}

        {result && policyHeadline ? (
          <div
            className={cx(
              "grid gap-10 border-t border-line pt-8 transition-opacity @3xl:grid-cols-[17rem_minmax(0,1fr)] @3xl:gap-12",
              loading && "opacity-50",
            )}
          >
            <div className="flex min-w-0 flex-col gap-5">
              <div className="flex items-center justify-between gap-2">
                <span className="truncate font-mono text-sm font-semibold text-fg">
                  {result.query.inputName}
                </span>
                <ActionButton
                  kind="share"
                  title={`CAA policy for ${result.query.inputName}`}
                  variant="ghost"
                />
              </div>

              <PrimaryResult
                label="Effective policy"
                lead={policyHeadline.lead}
                tone={policyHeadline.tone}
                value={policyHeadline.label}
              />

              <DetailList
                inline
                items={[
                  {
                    label: "Applied from",
                    value: result.effectiveName ? (
                      <span className="font-mono text-xs">{result.effectiveName}</span>
                    ) : (
                      "None"
                    ),
                  },
                  ...(testedPreset
                    ? [
                        {
                          label: testedPreset.label,
                          value: (
                            <StatusDot
                              tone={
                                caAllowed(result.normal, testedPreset.aliases)
                                  ? "success"
                                  : "danger"
                              }
                            >
                              {caAllowed(result.normal, testedPreset.aliases)
                                ? "Allowed"
                                : "Blocked"}
                            </StatusDot>
                          ),
                        },
                      ]
                    : []),
                  {
                    label: "Standard certs",
                    value: result.normal.unrestricted ? (
                      <StatusDot tone="warning">Any CA</StatusDot>
                    ) : result.normal.denied ? (
                      <StatusDot tone="danger">Denied</StatusDot>
                    ) : (
                      <StatusDot tone="success">
                        {result.normal.issuers.length}{" "}
                        {result.normal.issuers.length === 1 ? "CA" : "CAs"}
                      </StatusDot>
                    ),
                  },
                  {
                    label: "Wildcard certs",
                    value: result.wildcard.unrestricted ? (
                      <StatusDot tone="warning">Any CA</StatusDot>
                    ) : result.wildcard.denied ? (
                      <StatusDot muted>Denied</StatusDot>
                    ) : (
                      <StatusDot tone="success">
                        {result.wildcard.issuers.length}{" "}
                        {result.wildcard.issuers.length === 1 ? "CA" : "CAs"}
                      </StatusDot>
                    ),
                  },
                  {
                    label: "iodef reporting",
                    value: result.iodef.length ? (
                      <StatusDot tone="success">Configured</StatusDot>
                    ) : (
                      <StatusDot muted>Not set</StatusDot>
                    ),
                  },
                ]}
              />
            </div>

            <div className="flex min-w-0 flex-col gap-5">
              {rows.length ? (
                <DataTable
                  columns={[
                    {
                      key: "tag",
                      label: "Tag",
                      render: (row: CaaRow) => (
                        <span className="font-mono font-semibold">{row.tag}</span>
                      ),
                      value: (row: CaaRow) => row.tag,
                    },
                    {
                      key: "value",
                      label: "Value",
                      render: (row: CaaRow) => (
                        <span className="break-all font-mono text-[0.8125rem]">{row.value}</span>
                      ),
                      value: (row: CaaRow) => row.value,
                    },
                    {
                      key: "flags",
                      label: "Flags",
                      type: "number",
                      render: (row: CaaRow) => (
                        <span className="tabular font-mono text-xs text-muted">
                          {row.flags}
                          {row.critical ? " (critical)" : ""}
                        </span>
                      ),
                      value: (row: CaaRow) => row.flags,
                    },
                    {
                      key: "ttl",
                      label: "TTL",
                      type: "number",
                      render: (row: CaaRow) => (
                        <span className="tabular font-mono text-xs text-muted">
                          {formatCompactTtl(row.ttlSeconds)}
                        </span>
                      ),
                      value: (row: CaaRow) => row.ttlSeconds ?? -1,
                    },
                  ]}
                  label={`CAA records for ${result.effectiveName ?? result.query.inputName}`}
                  rowKey="id"
                  rows={rows}
                />
              ) : result.status === "undetermined" ? (
                <EmptyState
                  kind="error"
                  title={result.error ?? "Couldn't determine the effective CAA policy."}
                />
              ) : (
                <EmptyState title="No CAA records published. Switch to Generate CAA to create a policy." />
              )}

              {result.levels.length > 1 ? (
                <Disclosure title={`Inheritance walk (${result.levels.length} levels checked)`}>
                  <DetailList
                    inline
                    items={result.levels.map((level) => ({
                      label: <span className="font-mono text-xs">{level.name}</span>,
                      value: level.records.length ? (
                        <StatusDot tone="success">
                          {level.records.length} CAA{" "}
                          {level.records.length === 1 ? "record" : "records"}
                        </StatusDot>
                      ) : level.aliasTarget ? (
                        <span className="font-mono text-xs text-muted">
                          CNAME → {level.aliasTarget}
                        </span>
                      ) : (
                        <span className="text-xs text-muted">No CAA → checked parent</span>
                      ),
                    }))}
                  />
                </Disclosure>
              ) : null}

              {result.unknownCriticalTags.length > 0 ? (
                <StatusDot tone="danger">
                  Unknown critical CAA tags: {result.unknownCriticalTags.join(", ")}.
                </StatusDot>
              ) : null}
            </div>
          </div>
        ) : null}
      </section>
    </div>
  );
}

function GenerateCaaTab() {
  const [domain, setDomain] = useState("example.com");
  const [selectedCas, setSelectedCas] = useState<string[]>(["letsencrypt.org"]);
  const [allowWildcard, setAllowWildcard] = useState(true);
  const [iodef, setIodef] = useState("");

  const parsedHost = useMemo(() => {
    const trimmed = domain.trim();
    if (!trimmed) return { host: "example.com", error: null as string | null };
    try {
      const cleaned = cleanDnsInput(trimmed);
      if (cleaned.inputKind === "ip") {
        return { host: null, error: "CAA records apply to domain names, not IP addresses." };
      }
      return { host: cleaned.normalizedName, error: null as string | null };
    } catch (caught) {
      return {
        host: null,
        error: caught instanceof Error ? caught.message : "Enter a valid domain name.",
      };
    }
  }, [domain]);

  const zoneOutput = useMemo(() => {
    if (!parsedHost.host) return "";
    const cleanHost = parsedHost.host;
    const lines: string[] = [];
    if (!selectedCas.length) {
      lines.push(`${cleanHost}.  300  IN  CAA  0 issue ";"`);
      lines.push(`${cleanHost}.  300  IN  CAA  0 issuewild ";"`);
    } else {
      for (const ca of selectedCas) {
        lines.push(`${cleanHost}.  300  IN  CAA  0 issue "${ca}"`);
      }
      if (allowWildcard) {
        for (const ca of selectedCas) {
          lines.push(`${cleanHost}.  300  IN  CAA  0 issuewild "${ca}"`);
        }
      } else {
        lines.push(`${cleanHost}.  300  IN  CAA  0 issuewild ";"`);
      }
    }
    const trimmedIodef = iodef.replace(/[\r\n]/g, "").trim();
    if (trimmedIodef) {
      const normalized = /^mailto:|^https?:\/\//i.test(trimmedIodef)
        ? trimmedIodef
        : `mailto:${trimmedIodef}`;
      const escaped = normalized.replace(/\\/g, "\\\\").replace(/"/g, '\\"');
      lines.push(`${cleanHost}.  300  IN  CAA  0 iodef "${escaped}"`);
    }
    return lines.join("\n");
  }, [parsedHost.host, selectedCas, allowWildcard, iodef]);

  return (
    <div className="grid gap-8 @3xl:grid-cols-[19rem_minmax(0,1fr)] @3xl:items-start">
      <div className="flex min-w-0 flex-col gap-4 border-b border-line pb-6 @3xl:border-r @3xl:border-b-0 @3xl:pr-8 @3xl:pb-0">
        <TextField
          autoCapitalize="none"
          autoComplete="off"
          error={parsedHost.error}
          label="Domain"
          onChange={(event) => setDomain(event.target.value)}
          placeholder="example.com"
          spellCheck={false}
          value={domain}
        />
        <ChoiceGroup
          choices={CA_PRESETS.map((ca) => ({ value: ca.id, label: ca.label }))}
          label="Allowed Certificate Authorities"
          look="chips"
          multiple
          onChange={(val) => setSelectedCas(Array.isArray(val) ? val : [val])}
          value={selectedCas}
        />
        <Switch
          checked={allowWildcard}
          label="Allow wildcard certificates"
          onChange={(event) => setAllowWildcard(event.target.checked)}
        />
        <TextField
          autoCapitalize="none"
          autoComplete="off"
          label={
            <>
              Report email / URL <span className="font-normal text-faint">optional</span>
            </>
          }
          onChange={(event) => setIodef(event.target.value)}
          placeholder="security@example.com"
          spellCheck={false}
          value={iodef}
        />
      </div>

      <div className="flex min-w-0 flex-col gap-4">
        {parsedHost.error ? (
          <EmptyState
            description={parsedHost.error}
            kind="empty"
            title="Enter a valid domain to generate CAA records"
          />
        ) : (
          <CodeBlock code={zoneOutput} title="DNS CAA records (BIND / zone format)" />
        )}
        <DetailList
          inline
          items={[
            {
              label: "Standard certs",
              value: selectedCas.length ? (
                <StatusDot tone="success">
                  {selectedCas.length} {selectedCas.length === 1 ? "CA" : "CAs"} allowed
                </StatusDot>
              ) : (
                <StatusDot tone="warning">All CAs blocked</StatusDot>
              ),
            },
            {
              label: "Wildcard certs",
              value:
                selectedCas.length && allowWildcard ? (
                  <StatusDot tone="success">Allowed for selected CAs</StatusDot>
                ) : (
                  <StatusDot muted>Blocked (issuewild &quot;;&quot;)</StatusDot>
                ),
            },
          ]}
        />
      </div>
    </div>
  );
}

export function CaaCheckerClient() {
  return (
    <Tabs
      items={[
        { id: "check", label: "Check domain", content: <CheckDomainTab /> },
        { id: "generate", label: "Generate CAA", content: <GenerateCaaTab /> },
      ]}
      keepMounted
      label="CAA mode"
    />
  );
}
