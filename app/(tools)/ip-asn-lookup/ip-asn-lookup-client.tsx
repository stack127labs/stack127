"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ActionButton } from "@/components/ui/action-button";
import { Button } from "@/components/ui/button";
import { ChoiceGroup } from "@/components/ui/choices";
import { CodeBlock } from "@/components/ui/code-block";
import { EmptyState } from "@/components/ui/empty-state";
import { DetailList, PrimaryResult, StatusDot } from "@/components/ui/results";
import { StatusMessage } from "@/components/ui/status-message";
import { Tabs } from "@/components/ui/tabs";
import { TextField } from "@/components/ui/text-field";
import type { NetworkLookupResult } from "@/lib/ip-asn/types";

const EXAMPLES = [
  { value: "1.1.1.1", label: "1.1.1.1" },
  { value: "8.8.8.8", label: "8.8.8.8" },
  { value: "AS13335", label: "AS13335" },
  { value: "2606:4700:4700::1111", label: "2606:4700:4700::1111" },
] as const;

function safeHttpUrl(raw: string | null | undefined): string | null {
  if (!raw) return null;
  try {
    const parsed = new URL(raw);
    if (parsed.protocol === "https:" || parsed.protocol === "http:") return parsed.toString();
    return null;
  } catch {
    return null;
  }
}

function formatDate(raw: string | null): string {
  if (!raw) return "Unknown";
  const date = new Date(raw);
  if (Number.isNaN(date.getTime())) return raw;
  return date.toISOString().slice(0, 10);
}

function statusLabel(status: NetworkLookupResult["status"]): {
  label: string;
  tone: "success" | "warning" | "danger" | "neutral";
  detail: string;
} {
  switch (status) {
    case "registered":
      return { label: "Found in RDAP", tone: "success", detail: "" };
    case "not_registered":
      return {
        label: "Not found",
        tone: "warning",
        detail: "The regional registry returned no record for this IP address or ASN.",
      };
    case "no_service":
      return {
        label: "No RDAP service",
        tone: "warning",
        detail: "No public IANA RDAP server is listed for this address block or ASN.",
      };
    case "rate_limited":
      return {
        label: "Rate limited",
        tone: "warning",
        detail: "The regional registry rate-limited this request. Try again in a moment.",
      };
    case "blocked":
      return {
        label: "Blocked",
        tone: "danger",
        detail: "The regional registry blocked this lookup request.",
      };
    case "timeout":
      return {
        label: "Timed out",
        tone: "danger",
        detail: "The regional registry did not answer before the timeout.",
      };
    default:
      return {
        label: "Lookup error",
        tone: "danger",
        detail: "The regional registry returned an unexpected response.",
      };
  }
}

export function IpAsnLookupClient() {
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [detectingIp, setDetectingIp] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<NetworkLookupResult | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const runLookup = useCallback(async (rawQuery: string, syncUrl = true) => {
    const trimmed = rawQuery.trim();
    if (!trimmed) {
      setError("Enter an IPv4 address, IPv6 address, or ASN such as AS13335.");
      return;
    }

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setQuery(trimmed);
    setLoading(true);
    setError(null);

    if (syncUrl && typeof window !== "undefined") {
      const url = new URL(window.location.href);
      url.searchParams.set("query", trimmed);
      url.searchParams.delete("q");
      window.history.replaceState(null, "", url.toString());
    }

    try {
      const response = await fetch("/api/ip-asn-lookup", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ query: trimmed }),
        signal: controller.signal,
      });
      const payload = await response.json().catch(() => null);
      if (!response.ok) {
        const message =
          payload && typeof payload === "object" && "error" in payload && payload.error?.message
            ? String(payload.error.message)
            : "We could not complete this IP / ASN lookup.";
        setResult(null);
        setError(message);
        return;
      }
      setResult(payload as NetworkLookupResult);
    } catch (caught) {
      if (caught instanceof DOMException && caught.name === "AbortError") return;
      setResult(null);
      setError("Network error while contacting the lookup service. Try again.");
    } finally {
      if (abortRef.current === controller) {
        setLoading(false);
      }
    }
  }, []);

  async function lookupMyIp() {
    setDetectingIp(true);
    setError(null);
    try {
      const response = await fetch("/api/ip-asn-lookup");
      const data = (await response.json().catch(() => null)) as {
        ip?: string | null;
        reason?: string;
      } | null;
      if (!response.ok || !data?.ip) {
        setError(
          data?.reason === "local_or_private"
            ? "Your request arrived from a local or private network address. Enter a public IP or ASN to look up."
            : "Could not detect your public IP address. Enter an IP or ASN manually.",
        );
        return;
      }
      void runLookup(data.ip);
    } catch {
      setError("Could not detect your public IP address. Enter an IP or ASN manually.");
    } finally {
      setDetectingIp(false);
    }
  }

  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const initial = params.get("query") ?? params.get("q");
    if (initial?.trim()) {
      void runLookup(initial.trim(), false);
    }
    return () => abortRef.current?.abort();
  }, [runLookup]);

  const activeExample = EXAMPLES.find(
    (item) => item.value.toLowerCase() === query.trim().toLowerCase(),
  )?.value;

  const headlineValue = result
    ? result.query.kind === "asn"
      ? `AS${result.query.asn}`
      : result.routing?.asn
        ? `AS${result.routing.asn}`
        : result.query.normalized
    : "";

  const headlineOrg =
    result?.holder?.organization ??
    result?.holder?.name ??
    result?.autnum?.name ??
    result?.allocation?.name ??
    result?.routing?.networkName ??
    null;

  const statusMeta = result ? statusLabel(result.status) : null;
  const abuseUrl = safeHttpUrl(result?.abuse?.contactUri);
  const rawJson = result?.raw ? JSON.stringify(result.raw, null, 2) : null;

  return (
    <div className="flex flex-col gap-6">
      <form
        className="flex flex-col gap-3"
        onSubmit={(event) => {
          event.preventDefault();
          void runLookup(query);
        }}
      >
        <div className="grid grid-cols-1 gap-2.5 @2xl:grid-cols-[minmax(0,1fr)_auto_auto] @2xl:items-start">
          <TextField
            autoComplete="off"
            error={error}
            label="IP address or ASN"
            onChange={(event) => {
              setQuery(event.target.value);
              if (error) setError(null);
            }}
            placeholder="1.1.1.1, 2606:4700:4700::1111, or AS13335"
            spellCheck={false}
            type="search"
            value={query}
          />
          <Button
            className="@2xl:mt-[1.625rem]"
            disabled={loading || detectingIp}
            onClick={() => void lookupMyIp()}
            type="button"
            variant="secondary"
          >
            {detectingIp ? "Detecting…" : "My IP"}
          </Button>
          <Button className="@2xl:mt-[1.625rem]" disabled={loading} type="submit" variant="primary">
            {loading ? "Looking up…" : "Lookup"}
          </Button>
        </div>

        <ChoiceGroup
          choices={EXAMPLES.map((item) => ({ value: item.value, label: item.label }))}
          hideLabel
          label="Sample IP addresses and ASNs"
          look="chips"
          onChange={(value) => {
            if (typeof value === "string") void runLookup(value);
          }}
          value={activeExample ?? ""}
        />
      </form>

      {loading && !result ? (
        <div className="border-t border-line py-10">
          <EmptyState
            description="Querying the regional RDAP server and Team Cymru BGP routing table…"
            kind="loading"
            title="Running live lookup"
          />
        </div>
      ) : !result ? (
        <div className="border-t border-line py-10">
          <EmptyState
            description="Queries live ARIN, RIPE NCC, APNIC, LACNIC, and AFRINIC RDAP servers plus Team Cymru BGP routing tables."
            title="Enter an IPv4, IPv6, or ASN to look up"
          />
        </div>
      ) : statusMeta ? (
        <div className="flex flex-col gap-5 border-t border-line pt-6">
          {result.status !== "registered" ? (
            <StatusMessage tone={statusMeta.tone}>{statusMeta.detail}</StatusMessage>
          ) : null}

          <div className="grid grid-cols-1 items-start gap-9 @3xl:grid-cols-[17rem_minmax(0,1fr)]">
            {/* Flat summary rail directly on --bg */}
            <div className="flex min-w-0 flex-col gap-5">
              <PrimaryResult
                label={<span className="font-mono">{result.query.normalized}</span>}
                lead={headlineOrg ?? undefined}
                tone="accent"
                value={<span className="font-mono text-2xl font-semibold">{headlineValue}</span>}
              />

              <DetailList
                items={[
                  {
                    label: "Organization",
                    value: headlineOrg ?? "Not published",
                  },
                  ...(result.routing?.prefix
                    ? [
                        {
                          label: "BGP prefix",
                          value: <span className="font-mono text-xs">{result.routing.prefix}</span>,
                        },
                      ]
                    : []),
                  ...(result.routing?.asn
                    ? [
                        {
                          label: "Origin ASN",
                          value: (
                            <button
                              className="cursor-pointer font-mono text-xs text-accent-text underline decoration-accent-text/40 underline-offset-2 hover:decoration-accent-text"
                              onClick={() => void runLookup(`AS${result.routing?.asn}`)}
                              type="button"
                            >
                              AS{result.routing.asn}
                            </button>
                          ),
                        },
                      ]
                    : []),
                  {
                    label: "RIR",
                    value: (
                      <StatusDot tone={statusMeta.tone}>
                        {result.registry
                          ? `${result.registry.name}${result.registry.fromCache ? " (cached)" : ""}`
                          : statusMeta.label}
                      </StatusDot>
                    ),
                  },
                  {
                    label: "Country",
                    value:
                      result.allocation?.country ??
                      result.autnum?.country ??
                      result.holder?.country ??
                      result.routing?.countryCode ??
                      "Not published",
                  },
                ]}
              />
            </div>

            {/* Flat right inspector tabs */}
            <div className="min-w-0">
              <Tabs
                items={[
                  {
                    id: "routing",
                    label: "Routing",
                    content: (
                      <div className="flex flex-col gap-5">
                        <DetailList
                          items={[
                            ...(result.routing
                              ? [
                                  {
                                    label: "BGP status",
                                    value: (
                                      <StatusDot
                                        tone={result.routing.prefix ? "success" : "warning"}
                                      >
                                        {result.routing.prefix
                                          ? `Announced (${result.routing.source})`
                                          : "Unannounced"}
                                      </StatusDot>
                                    ),
                                  },
                                  {
                                    label: "Announced network",
                                    value: result.routing.networkName ?? "Not listed",
                                  },
                                ]
                              : []),
                            {
                              label: result.query.kind === "asn" ? "AS range" : "Netblock",
                              value: (
                                <span className="font-mono text-xs">
                                  {result.allocation?.range ??
                                    result.autnum?.range ??
                                    "Not published"}
                                </span>
                              ),
                            },
                            {
                              label: "Registry handle",
                              value: (
                                <span className="font-mono text-xs">
                                  {result.allocation?.handle ?? result.autnum?.handle ?? "None"}
                                </span>
                              ),
                            },
                            ...(result.allocation?.type
                              ? [{ label: "Allocation type", value: result.allocation.type }]
                              : []),
                            ...(result.abuse?.email
                              ? [
                                  {
                                    label: "Abuse email",
                                    value: (
                                      <span className="inline-flex flex-wrap items-center gap-2 font-mono text-xs">
                                        <span className="break-all">{result.abuse.email}</span>
                                        <ActionButton
                                          kind="copy"
                                          label="Copy"
                                          size="sm"
                                          text={result.abuse.email}
                                          variant="ghost"
                                        />
                                      </span>
                                    ),
                                  },
                                ]
                              : []),
                            {
                              label: "Status",
                              value:
                                (result.allocation?.status ?? result.autnum?.status ?? []).join(
                                  ", ",
                                ) || "None",
                            },
                            ...result.events.map((item) => ({
                              label: item.action,
                              value: (
                                <span className="tabular font-mono text-xs">
                                  {formatDate(item.date)}
                                </span>
                              ),
                            })),
                            {
                              label: "Lookup time",
                              value: (
                                <span className="tabular font-mono text-xs">
                                  {result.durationMs} ms
                                </span>
                              ),
                            },
                          ]}
                        />
                        {result.notes.length > 0 ? (
                          <StatusMessage tone="neutral">{result.notes.join(" ")}</StatusMessage>
                        ) : null}
                      </div>
                    ),
                  },
                  {
                    id: "abuse",
                    label: "Abuse",
                    content:
                      result.abuse &&
                      (result.abuse.email ||
                        result.abuse.phone ||
                        abuseUrl ||
                        result.abuse.name) ? (
                        <DetailList
                          items={[
                            ...(result.abuse.email
                              ? [
                                  {
                                    label: "Abuse email",
                                    value: (
                                      <span className="inline-flex flex-wrap items-center gap-2 font-mono text-xs">
                                        <span className="break-all">{result.abuse.email}</span>
                                        <ActionButton
                                          kind="copy"
                                          label="Copy"
                                          size="sm"
                                          text={result.abuse.email}
                                          variant="ghost"
                                        />
                                      </span>
                                    ),
                                  },
                                ]
                              : []),
                            ...(result.abuse.phone
                              ? [
                                  {
                                    label: "Abuse phone",
                                    value: (
                                      <span className="inline-flex flex-wrap items-center gap-2 font-mono text-xs">
                                        <span>{result.abuse.phone}</span>
                                        <ActionButton
                                          kind="copy"
                                          label="Copy"
                                          size="sm"
                                          text={result.abuse.phone}
                                          variant="ghost"
                                        />
                                      </span>
                                    ),
                                  },
                                ]
                              : []),
                            ...(result.abuse.name
                              ? [{ label: "Contact role", value: result.abuse.name }]
                              : []),
                            ...(abuseUrl
                              ? [
                                  {
                                    label: "Abuse form / URI",
                                    value: (
                                      <a
                                        className="break-all font-mono text-xs text-accent-text underline underline-offset-2"
                                        href={abuseUrl}
                                        rel="noopener noreferrer"
                                        target="_blank"
                                      >
                                        {abuseUrl}
                                      </a>
                                    ),
                                  },
                                ]
                              : []),
                          ]}
                        />
                      ) : (
                        <EmptyState
                          description="The regional registry did not include a structured abuse email or phone contact in this RDAP response."
                          title="No abuse contact published"
                        />
                      ),
                  },
                  {
                    id: "raw",
                    label: "Raw RDAP",
                    content: rawJson ? (
                      <CodeBlock
                        code={rawJson}
                        language="json"
                        maxHeight="26rem"
                        title={result.registry ? `${result.registry.name} RDAP JSON` : "RDAP JSON"}
                        wrap
                      />
                    ) : (
                      <EmptyState
                        description="No raw RDAP JSON body was returned for this query."
                        title="No raw RDAP payload"
                      />
                    ),
                  },
                ]}
                label="IP and ASN details"
              />
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
