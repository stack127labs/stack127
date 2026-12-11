"use client";

import Link from "next/link";
import { type FormEvent, type ReactNode, useEffect, useMemo, useRef, useState } from "react";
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
import { Tabs } from "@/components/ui/tabs";
import { TextField } from "@/components/ui/text-field";
import { dnsRecordsCsv } from "@/lib/dns/export";
import { dnsResolverProfiles, isDnsResolver, resolverLabel } from "@/lib/dns/resolvers";
import { traceLinkForLookup } from "@/lib/dns/result-presentation";
import {
  type DnsAddressDetail,
  type DnsLookupResponse,
  type DnsResolver,
  type DnsSelection,
  dnsRecordTypes,
  type NormalizedDnsRecord,
} from "@/lib/dns/types";
import {
  cleanDnsInput,
  DnsApiError,
  formatCompactTtl,
  postDnsApi,
  syncUrlQuery,
} from "@/lib/dns/ui-helpers";

const typeOptions: SelectOption[] = [
  { value: "all", label: "All records" },
  ...dnsRecordTypes.map((type) => ({ value: type, label: type })),
];

const resolverOptions: SelectOption[] = dnsResolverProfiles.map((profile) => ({
  value: profile.id,
  label: profile.label,
}));

function TabLabel({ children, count }: { children: ReactNode; count: number }) {
  return (
    <>
      {children}
      <span className="tabular ml-1.5 font-mono text-xs text-faint">
        <span className="sr-only">(</span>
        {count.toLocaleString("en-US")}
        <span className="sr-only">)</span>
      </span>
    </>
  );
}

function detectMailProvider(records: NormalizedDnsRecord[]): string | null {
  const mx = records.filter((record) => record.type === "MX");
  if (!mx.length) return null;
  const joined = mx.map((record) => record.value.toLowerCase()).join(" ");
  if (joined.includes("google.com") || joined.includes("googlemail.com")) return "Google Workspace";
  if (joined.includes("outlook.com") || joined.includes("protection.outlook.com"))
    return "Microsoft 365";
  if (joined.includes("mx.cloudflare.net")) return "Cloudflare Email";
  if (joined.includes("messagingengine.com")) return "Fastmail";
  if (joined.includes("protonmail.ch")) return "Proton Mail";
  if (joined.includes("zoho.")) return "Zoho Mail";
  if (joined.includes("migadu.com")) return "Migadu";
  if (joined.includes("improvmx.com")) return "ImprovMX";
  const firstHost = mx[0].value.trim().split(/\s+/).slice(1).join(" ").replace(/\.$/, "");
  return firstHost || `${mx.length} MX`;
}

function detectSpf(records: NormalizedDnsRecord[]): { found: boolean; policy: string } | null {
  const txt = records.filter((record) => record.type === "TXT");
  if (!txt.length) return null;
  const spf = txt.find((record) => /(?:^|")v=spf1\b/i.test(record.value.trim()));
  if (!spf) return { found: false, policy: "No SPF" };
  if (/-all\b/i.test(spf.value)) return { found: true, policy: "SPF (-all)" };
  if (/~all\b/i.test(spf.value)) return { found: true, policy: "SPF (~all)" };
  return { found: true, policy: "SPF present" };
}

function summarizeStatus(data: DnsLookupResponse): { label: string; tone: BadgeTone } {
  const codes = new Set(data.queryResults.map((result) => result.responseCode).filter(Boolean));
  if (codes.has("NXDOMAIN")) return { label: "NXDOMAIN", tone: "warning" };
  if (codes.has("SERVFAIL")) return { label: "SERVFAIL", tone: "danger" };
  if (codes.has("REFUSED")) return { label: "REFUSED", tone: "danger" };
  if (data.queryResults.every((result) => result.outcome === "timeout"))
    return { label: "Timed out", tone: "danger" };
  if (codes.has("NOERROR")) return { label: "NOERROR", tone: "success" };
  return { label: "Checked", tone: "neutral" };
}

function summarizeDnssec(data: DnsLookupResponse): { label: string; tone: BadgeTone } {
  if (data.query.resolver === "authoritative") {
    const hasKeys = data.queryResults.some(
      (result) =>
        (result.requestedType === "DS" || result.requestedType === "DNSKEY") &&
        result.terminalRecords.length > 0,
    );
    return hasKeys
      ? { label: "DS / DNSKEY present", tone: "success" }
      : { label: "Authoritative (no AD)", tone: "neutral" };
  }
  const adFlags = data.queryResults
    .map((result) => result.flags.authenticatedData)
    .filter((flag): flag is boolean => flag !== null);
  if (adFlags.some((flag) => flag)) return { label: "Signed (AD)", tone: "success" };
  if (adFlags.length) return { label: "Unsigned", tone: "neutral" };
  return { label: "Not reported", tone: "neutral" };
}

function formatZoneLines(data: DnsLookupResponse, records: NormalizedDnsRecord[]) {
  if (!records.length) {
    return `; No terminal DNS records returned for ${data.query.normalizedName} (${data.query.selection.toUpperCase()})`;
  }
  const lines = [
    `; ${data.query.normalizedName} · ${resolverLabel(data.query.resolver)} · ${data.durationMs} ms`,
  ];
  for (const record of records) {
    const owner = `${record.ownerName}.`.padEnd(28);
    const ttl = String(record.resolverTtlSeconds ?? "").padStart(6);
    const type = record.type.padEnd(7);
    lines.push(`${owner} ${ttl} IN ${type} ${record.value}`);
  }
  return lines.join("\n");
}

type TableRow = NormalizedDnsRecord & { id: string; networkNote: string | null };

function buildRows(records: NormalizedDnsRecord[], addressDetails: DnsAddressDetail[]): TableRow[] {
  const byIp = new Map(addressDetails.map((detail) => [detail.address, detail]));
  return records.map((record, index) => {
    const detail = record.type === "A" || record.type === "AAAA" ? byIp.get(record.value) : null;
    const noteParts = [
      detail?.asn ? `AS${detail.asn}` : null,
      detail?.networkName ?? null,
      detail?.countryCode ?? null,
    ].filter(Boolean);
    return {
      ...record,
      id: `${record.ownerName}-${record.type}-${record.value}-${index}`,
      networkNote: noteParts.length ? noteParts.join(" · ") : null,
    };
  });
}

function RecordsTable({
  rows,
  isAuthoritative,
  label,
}: {
  rows: TableRow[];
  isAuthoritative: boolean;
  label: string;
}) {
  if (!rows.length) {
    return <EmptyState title="No records returned for this filter." />;
  }
  return (
    <DataTable
      columns={[
        {
          key: "type",
          label: "Type",
          render: (row: TableRow) => (
            <span className="font-mono font-semibold text-fg">{row.type}</span>
          ),
          value: (row: TableRow) => row.type,
        },
        {
          key: "value",
          label: "Value",
          render: (row: TableRow) => (
            <div className="min-w-0">
              <span className="block break-all font-mono text-[0.8125rem] text-fg">
                {row.value}
              </span>
              {row.networkNote ? (
                <span className="mt-0.5 block text-xs text-muted">{row.networkNote}</span>
              ) : null}
            </div>
          ),
          value: (row: TableRow) => row.value,
        },
        {
          key: "ttl",
          label: isAuthoritative ? "Auth TTL" : "Resolver TTL",
          type: "number",
          render: (row: TableRow) => (
            <span className="tabular font-mono text-xs whitespace-nowrap text-muted">
              {formatCompactTtl(row.resolverTtlSeconds)}
            </span>
          ),
          value: (row: TableRow) => row.resolverTtlSeconds ?? -1,
        },
      ]}
      label={label}
      rowKey="id"
      rows={rows}
    />
  );
}

export function DnsLookupClient() {
  const [name, setName] = useState("");
  const [selection, setSelection] = useState<DnsSelection>("all");
  const [resolver, setResolver] = useState<DnsResolver>("cloudflare");
  const [error, setError] = useState<string | null>(null);
  const [requestError, setRequestError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<DnsLookupResponse | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  async function runLookup(
    rawName: string,
    nextSelection: DnsSelection,
    nextResolver: DnsResolver,
  ) {
    let effectiveSelection = nextSelection;
    let normalizedName = rawName.trim();
    try {
      const normalized = cleanDnsInput(rawName);
      normalizedName = normalized.normalizedName;
      if (normalized.inputKind === "ip" && effectiveSelection !== "PTR") {
        effectiveSelection = "PTR";
        setSelection("PTR");
      } else if (normalized.inputKind === "name" && effectiveSelection === "PTR") {
        effectiveSelection = "all";
        setSelection("all");
      }
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Enter a valid domain or IP.");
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
      const data = await postDnsApi<DnsLookupResponse>(
        "/api/dns/lookup",
        { name: normalizedName, selection: effectiveSelection, resolver: nextResolver },
        controller.signal,
      );
      setResult(data);
      syncUrlQuery({
        name: data.query.normalizedName,
        type: data.query.selection === "all" ? null : data.query.selection,
        resolver: data.query.resolver === "cloudflare" ? null : data.query.resolver,
      });
    } catch (caught) {
      if (controller.signal.aborted) return;
      if (caught instanceof DnsApiError && caught.status === 400) {
        setError(caught.message);
      } else {
        setRequestError(
          caught instanceof Error ? caught.message : "Couldn't run the DNS lookup right now.",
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
    const initialType = params.get("type")?.toUpperCase();
    const initialResolver = params.get("resolver")?.toLowerCase();
    const sel: DnsSelection =
      initialType && (dnsRecordTypes as readonly string[]).includes(initialType)
        ? (initialType as DnsSelection)
        : "all";
    const res: DnsResolver = isDnsResolver(initialResolver) ? initialResolver : "cloudflare";
    setSelection(sel);
    setResolver(res);
    if (initialName) {
      setName(initialName);
      void runLookup(initialName, sel, res);
    }
  }, []);

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    void runLookup(name, selection, resolver);
  }

  const allRecords = useMemo(
    () => (result ? result.queryResults.flatMap((entry) => entry.terminalRecords) : []),
    [result],
  );
  const allRows = useMemo(
    () => (result ? buildRows(allRecords, result.addressDetails) : []),
    [result, allRecords],
  );

  const tabs = useMemo(() => {
    if (!result) return [];
    const isAuth = result.query.resolver === "authoritative";
    const groups: Array<{ id: string; label: string; rows: TableRow[] }> = [
      { id: "all", label: "All", rows: allRows },
    ];
    const ipRows = allRows.filter((row) => row.type === "A" || row.type === "AAAA");
    const mxRows = allRows.filter((row) => row.type === "MX");
    const txtRows = allRows.filter((row) => row.type === "TXT");
    const nsRows = allRows.filter((row) => row.type === "NS");
    const otherRows = allRows.filter((row) => !["A", "AAAA", "MX", "TXT", "NS"].includes(row.type));
    if (result.query.selection === "all") {
      if (ipRows.length) groups.push({ id: "ip", label: "A / AAAA", rows: ipRows });
      if (mxRows.length) groups.push({ id: "mx", label: "MX", rows: mxRows });
      if (txtRows.length) groups.push({ id: "txt", label: "TXT", rows: txtRows });
      if (nsRows.length) groups.push({ id: "ns", label: "NS", rows: nsRows });
      if (otherRows.length) groups.push({ id: "other", label: "Other", rows: otherRows });
    }
    const items = groups.map((group) => ({
      id: group.id,
      label: <TabLabel count={group.rows.length}>{group.label}</TabLabel>,
      content: (
        <RecordsTable
          isAuthoritative={isAuth}
          label={`${group.label} DNS records for ${result.query.normalizedName}`}
          rows={group.rows}
        />
      ),
    }));
    items.push({
      id: "raw",
      label: <>Raw</>,
      content: (
        <div className="flex flex-col gap-4">
          <CodeBlock
            code={formatZoneLines(result, allRecords)}
            maxHeight="22rem"
            title={`${result.query.normalizedName} · ${resolverLabel(result.query.resolver)}`}
          />
          <Disclosure title="JSON response">
            <CodeBlock
              code={JSON.stringify(result, null, 2)}
              language="json"
              maxHeight="20rem"
              title="Raw lookup JSON"
            />
          </Disclosure>
        </div>
      ),
    });
    return items;
  }, [result, allRecords, allRows]);

  const status = result ? summarizeStatus(result) : null;
  const dnssec = result ? summarizeDnssec(result) : null;
  const mail = result ? detectMailProvider(allRecords) : null;
  const spf = result && result.query.selection === "all" ? detectSpf(allRecords) : null;
  const traceHref = result ? traceLinkForLookup(result) : null;

  return (
    <div className="flex flex-col">
      <form
        className="grid gap-3 @2xl:grid-cols-[minmax(0,2fr)_9.5rem_12.5rem_auto] @2xl:items-start"
        noValidate
        onSubmit={onSubmit}
      >
        <TextField
          autoCapitalize="none"
          autoComplete="off"
          error={error}
          inputMode="url"
          label="Domain or IP"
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
            if (val) setSelection(val as DnsSelection);
          }}
          options={typeOptions}
          value={selection}
        />
        <Select
          label={
            <>
              Resolver <span className="font-normal text-faint">optional</span>
            </>
          }
          onChange={(val) => {
            if (val && isDnsResolver(val)) setResolver(val);
          }}
          options={resolverOptions}
          value={resolver}
        />
        <Button aria-busy={loading} className="@2xl:mt-[1.625rem]" type="submit" variant="primary">
          Lookup
        </Button>
      </form>

      <section aria-busy={loading || undefined} aria-label="DNS lookup result" className="mt-8">
        <StatusMessage
          className={loading || requestError ? "mb-6" : "sr-only"}
          tone={requestError ? "danger" : "neutral"}
        >
          {loading
            ? `Looking up ${name} via ${resolverLabel(resolver)}…`
            : (requestError ??
              (result
                ? `${result.query.normalizedName}: ${allRecords.length} DNS records found.`
                : ""))}
        </StatusMessage>

        {requestError && !result ? (
          <EmptyState
            action={
              <Button onClick={() => void runLookup(name, selection, resolver)} variant="secondary">
                Try again
              </Button>
            }
            kind="error"
            title={requestError}
          />
        ) : null}

        {result ? (
          <div
            className={cx(
              "grid gap-10 border-t border-line pt-8 transition-opacity @3xl:grid-cols-[17rem_minmax(0,1fr)] @3xl:gap-12",
              loading && "opacity-50",
            )}
          >
            <div className="flex min-w-0 flex-col gap-5">
              <div className="flex items-center justify-between gap-2">
                <span className="truncate font-mono text-sm font-semibold text-fg">
                  {result.query.normalizedName}
                </span>
                <div className="flex shrink-0 items-center gap-1">
                  <ActionButton
                    data={() =>
                      dnsRecordsCsv({
                        authoritative: result.query.resolver === "authoritative",
                        queryResults: result.queryResults,
                        resolverLabel: resolverLabel(result.query.resolver),
                      })
                    }
                    filename={`${result.query.normalizedName}-dns.csv`}
                    kind="download"
                    label="CSV"
                    type="text/csv;charset=utf-8"
                    variant="ghost"
                  />
                  <ActionButton
                    kind="share"
                    title={`DNS records for ${result.query.normalizedName}`}
                    variant="ghost"
                  />
                </div>
              </div>

              <PrimaryResult
                label="Records found"
                lead={
                  result.aliasChain.length
                    ? `Alias: ${result.aliasChain.map((edge) => edge.to).join(" → ")}`
                    : undefined
                }
                tone={allRecords.length > 0 ? "accent" : "neutral"}
                value={allRecords.length.toLocaleString("en-US")}
              />

              <DetailList
                inline
                items={[
                  ...(status
                    ? [
                        {
                          label: "Status",
                          value: <StatusDot tone={status.tone}>{status.label}</StatusDot>,
                        },
                      ]
                    : []),
                  ...(dnssec
                    ? [
                        {
                          label: "DNSSEC",
                          value: <StatusDot tone={dnssec.tone}>{dnssec.label}</StatusDot>,
                        },
                      ]
                    : []),
                  ...(mail ? [{ label: "Mail", value: mail }] : []),
                  ...(spf
                    ? [
                        {
                          label: "SPF",
                          value: (
                            <StatusDot muted={!spf.found} tone={spf.found ? "success" : "neutral"}>
                              {spf.policy}
                            </StatusDot>
                          ),
                        },
                      ]
                    : []),
                  { label: "Source", value: resolverLabel(result.query.resolver) },
                  {
                    label: "Latency",
                    value: (
                      <span className="tabular font-mono text-xs">{result.durationMs} ms</span>
                    ),
                  },
                ]}
              />

              {traceHref ? (
                <Link
                  className="text-sm text-fg underline decoration-line-strong underline-offset-3 hover:decoration-current"
                  href={traceHref.href}
                >
                  Trace delegation from root →
                </Link>
              ) : null}
            </div>

            <div className="flex min-w-0 flex-col gap-5">
              <Tabs
                items={tabs}
                keepMounted
                key={`${result.query.normalizedName}-${result.query.selection}-${result.query.resolver}-${result.checkedAt}`}
                label="DNS record types"
              />

              {result.warnings.length ? (
                <div className="flex flex-col gap-1.5 border-t border-line pt-4">
                  {result.warnings.map((warning, index) => (
                    <StatusDot key={`${warning.code}-${index}`} muted tone="warning">
                      {warning.message}
                    </StatusDot>
                  ))}
                </div>
              ) : null}
            </div>
          </div>
        ) : null}
      </section>
    </div>
  );
}
