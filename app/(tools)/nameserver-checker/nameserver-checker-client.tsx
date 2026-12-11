"use client";

import { type FormEvent, useEffect, useMemo, useRef, useState } from "react";
import { ActionButton } from "@/components/ui/action-button";
import { Button } from "@/components/ui/button";
import { CodeBlock } from "@/components/ui/code-block";
import { DataTable } from "@/components/ui/data-table";
import { Disclosure } from "@/components/ui/disclosure";
import { EmptyState } from "@/components/ui/empty-state";
import { type BadgeTone, DetailList, PrimaryResult, StatusDot } from "@/components/ui/results";
import { StatusMessage } from "@/components/ui/status-message";
import { cx } from "@/components/ui/styles";
import { TextField } from "@/components/ui/text-field";
import type { DelegationCheck } from "@/lib/dns/diagnostic-types";
import { cleanDnsInput, DnsApiError, postDnsApi, syncUrlQuery } from "@/lib/dns/ui-helpers";

function detectDnsProvider(hosts: string[]): string {
  const joined = hosts.join(" ").toLowerCase();
  if (joined.includes(".ns.cloudflare.com")) return "Cloudflare";
  if (joined.includes("awsdns-")) return "Amazon Route 53";
  if (joined.includes("googledomains.com") || joined.includes("google.com"))
    return "Google Cloud DNS";
  if (joined.includes("domaincontrol.com")) return "GoDaddy";
  if (joined.includes("registrar-servers.com") || joined.includes("namecheaphosting.com"))
    return "Namecheap";
  if (joined.includes("digitalocean.com")) return "DigitalOcean";
  if (joined.includes("hetzner.")) return "Hetzner DNS";
  if (joined.includes("vercel-dns.com")) return "Vercel DNS";
  if (joined.includes("azure-dns.")) return "Azure DNS";
  if (joined.includes("dnsimple.com")) return "DNSimple";
  if (joined.includes("nsone.net")) return "NS1";
  if (joined.includes("bunny.net")) return "Bunny DNS";
  if (joined.includes("porkbun.com")) return "Porkbun";
  return hosts[0]?.split(".").slice(-2).join(".") || "Unknown";
}

type NsRow = {
  id: string;
  hostname: string;
  ipv4: string[];
  ipv6: string[];
  delegationLabel: string;
  delegationTone: BadgeTone;
  delegationMuted: boolean;
  transportLabel: string;
  transportTone: BadgeTone;
  asnSummary: string | null;
};

export function NameserverCheckerClient() {
  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [requestError, setRequestError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<DelegationCheck | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  async function runCheck(rawName: string) {
    let normalizedName = rawName.trim();
    try {
      const normalized = cleanDnsInput(rawName);
      if (normalized.inputKind === "ip") {
        setError("Enter a domain name rather than an IP address.");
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
      const data = await postDnsApi<DelegationCheck>(
        "/api/dns/nameserver-checker",
        { name: normalizedName },
        controller.signal,
      );
      setResult(data);
      syncUrlQuery({ name: data.zone });
    } catch (caught) {
      if (controller.signal.aborted) return;
      if (caught instanceof DnsApiError && caught.status === 400) {
        setError(caught.message);
      } else {
        setRequestError(
          caught instanceof Error ? caught.message : "Couldn't complete the nameserver check.",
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

  const derived = useMemo(() => {
    if (!result) return null;
    const parentSet = new Set(result.parentDelegatedNameservers);
    const childSet = new Set(result.childPublishedNameservers);
    const allHosts = [...new Set([...parentSet, ...childSet])].sort();
    const addressMap = new Map(
      result.nameserverAddresses.map((entry) => [entry.hostname, entry.addresses]),
    );
    const detailMap = new Map(result.addressDetails.map((entry) => [entry.address, entry]));

    let matched = 0;
    let hasIpv6 = false;
    const asns = new Set<number>();

    const rows: NsRow[] = allHosts.map((hostname) => {
      const inParent = parentSet.has(hostname);
      const inChild = childSet.has(hostname);
      if (inParent && inChild) matched += 1;

      const ips = addressMap.get(hostname) ?? [];
      const ipv4 = ips.filter((ip) => !ip.includes(":"));
      const ipv6 = ips.filter((ip) => ip.includes(":"));
      if (ipv6.length) hasIpv6 = true;

      const hostAsns = new Set<string>();
      for (const ip of ips) {
        const detail = detailMap.get(ip);
        if (detail?.asn) {
          asns.add(detail.asn);
          hostAsns.add(`AS${detail.asn}`);
        }
      }

      const probes = result.reachability.filter((item) => item.server.hostname === hostname);
      const checkedProbes = probes.filter((item) => !item.skippedReason);
      const udpOk = checkedProbes.some((item) => item.udp.reachable && item.udp.authoritative);
      const tcpOk = checkedProbes.some((item) => item.tcp.reachable && item.tcp.authoritative);
      const anyReachable = checkedProbes.some((item) => item.udp.reachable || item.tcp.reachable);

      let transportLabel = "UDP + TCP";
      let transportTone: BadgeTone = "success";
      if (!checkedProbes.length) {
        transportLabel = "Not probed";
        transportTone = "neutral";
      } else if (udpOk && tcpOk) {
        transportLabel = "UDP + TCP";
        transportTone = "success";
      } else if (udpOk || tcpOk) {
        transportLabel = udpOk ? "UDP only" : "TCP only";
        transportTone = "warning";
      } else if (anyReachable) {
        transportLabel = "Non-auth";
        transportTone = "warning";
      } else {
        transportLabel = "Unreachable";
        transportTone = "danger";
      }

      const delegationLabel =
        inParent && inChild ? "Parent + child" : inParent ? "Parent only" : "Child only";
      const delegationTone: BadgeTone = inParent && inChild ? "success" : "warning";

      return {
        id: hostname,
        hostname,
        ipv4,
        ipv6,
        delegationLabel,
        delegationTone,
        delegationMuted: !(inParent && inChild),
        transportLabel,
        transportTone,
        asnSummary: hostAsns.size ? [...hostAsns].join(", ") : null,
      };
    });

    const inSync =
      matched === allHosts.length && allHosts.length > 0 && parentSet.size === childSet.size;
    const provider = detectDnsProvider(allHosts);
    return {
      rows,
      matched,
      total: allHosts.length,
      inSync,
      hasIpv6,
      asnCount: asns.size,
      provider,
    };
  }, [result]);

  return (
    <div className="flex flex-col">
      <form
        className="grid gap-3 @xl:grid-cols-[minmax(0,1fr)_auto] @xl:items-start"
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
          placeholder="stack127.com"
          spellCheck={false}
          type="search"
          value={name}
        />
        <Button aria-busy={loading} className="@xl:mt-[1.625rem]" type="submit" variant="primary">
          Check
        </Button>
      </form>

      <section
        aria-busy={loading || undefined}
        aria-label="Nameserver delegation result"
        className="mt-8"
      >
        <StatusMessage
          className={loading || requestError ? "mb-6" : "sr-only"}
          tone={requestError ? "danger" : "neutral"}
        >
          {loading
            ? `Checking parent and child delegation for ${name}…`
            : (requestError ??
              (result && derived
                ? `${result.zone}: ${derived.matched} of ${derived.total} nameservers match parent and child.`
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
                  {result.zone}
                </span>
                <ActionButton
                  kind="share"
                  title={`Nameserver delegation for ${result.zone}`}
                  variant="ghost"
                />
              </div>

              <PrimaryResult
                label="DNS provider"
                lead={`Parent zone: ${result.parentZone}`}
                tone="accent"
                value={derived.provider}
              />

              <DetailList
                inline
                items={[
                  {
                    label: "Parent vs child",
                    value: (
                      <StatusDot tone={derived.inSync ? "success" : "warning"}>
                        {derived.matched} / {derived.total} match
                      </StatusDot>
                    ),
                  },
                  {
                    label: "Glue records",
                    value: result.parentGlue.length ? (
                      <StatusDot tone="success">{result.parentGlue.length} published</StatusDot>
                    ) : (
                      <StatusDot muted>Not required</StatusDot>
                    ),
                  },
                  {
                    label: "IPv6",
                    value: (
                      <StatusDot
                        muted={!derived.hasIpv6}
                        tone={derived.hasIpv6 ? "success" : "neutral"}
                      >
                        {derived.hasIpv6 ? "Enabled" : "IPv4 only"}
                      </StatusDot>
                    ),
                  },
                  {
                    label: "Redundancy",
                    value: `${derived.total} ${derived.total === 1 ? "host" : "hosts"}${derived.asnCount ? ` · ${derived.asnCount} ${derived.asnCount === 1 ? "ASN" : "ASNs"}` : ""}`,
                  },
                  { label: "Check time", value: `${result.durationMs} ms` },
                ]}
              />
            </div>

            <div className="flex min-w-0 flex-col gap-5">
              <DataTable
                columns={[
                  {
                    key: "hostname",
                    label: "Nameserver",
                    render: (row: NsRow) => (
                      <div className="min-w-0">
                        <span className="block whitespace-nowrap font-mono text-[0.8125rem] font-medium text-fg">
                          {row.hostname}
                        </span>
                        {row.asnSummary ? (
                          <span className="mt-0.5 block font-mono text-xs text-faint">
                            {row.asnSummary}
                          </span>
                        ) : null}
                      </div>
                    ),
                    value: (row: NsRow) => row.hostname,
                  },
                  {
                    key: "ips",
                    label: "IPv4 / IPv6",
                    render: (row: NsRow) => (
                      <div className="flex flex-col gap-0.5 font-mono text-xs">
                        {row.ipv4.length ? (
                          <span className="text-fg">{row.ipv4.join(", ")}</span>
                        ) : null}
                        {row.ipv6.length ? (
                          <span className="break-all text-muted">{row.ipv6.join(", ")}</span>
                        ) : null}
                        {!row.ipv4.length && !row.ipv6.length ? (
                          <span className="text-faint">—</span>
                        ) : null}
                      </div>
                    ),
                    value: (row: NsRow) => [...row.ipv4, ...row.ipv6].join(" "),
                  },
                  {
                    key: "delegation",
                    label: "Delegation",
                    render: (row: NsRow) => (
                      <StatusDot
                        className="whitespace-nowrap"
                        muted={row.delegationMuted}
                        tone={row.delegationTone}
                      >
                        {row.delegationLabel}
                      </StatusDot>
                    ),
                    value: (row: NsRow) => row.delegationLabel,
                  },
                  {
                    key: "transport",
                    label: "Reachable",
                    render: (row: NsRow) => (
                      <StatusDot className="whitespace-nowrap" tone={row.transportTone}>
                        {row.transportLabel}
                      </StatusDot>
                    ),
                    value: (row: NsRow) => row.transportLabel,
                  },
                ]}
                label={`Authoritative nameservers for ${result.zone}`}
                rowKey="id"
                rows={derived.rows}
              />

              {result.findings.length ? (
                <div className="flex flex-col gap-1.5 border-t border-line pt-4">
                  {result.findings.map((finding, index) => (
                    <StatusDot key={index} tone="warning">
                      {finding}
                    </StatusDot>
                  ))}
                </div>
              ) : null}

              {result.notes.length ? (
                <div className="flex flex-col gap-1">
                  {result.notes.map((note, index) => (
                    <p className="text-xs text-muted" key={index}>
                      {note}
                    </p>
                  ))}
                </div>
              ) : null}

              <Disclosure title="Raw delegation JSON">
                <CodeBlock
                  code={JSON.stringify(result, null, 2)}
                  language="json"
                  maxHeight="20rem"
                  title={`Delegation check · ${result.zone}`}
                />
              </Disclosure>
            </div>
          </div>
        ) : null}
      </section>
    </div>
  );
}
