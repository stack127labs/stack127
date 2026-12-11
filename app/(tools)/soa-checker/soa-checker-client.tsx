"use client";

import { type FormEvent, useEffect, useMemo, useRef, useState } from "react";
import { ActionButton } from "@/components/ui/action-button";
import { Button } from "@/components/ui/button";
import { CodeBlock } from "@/components/ui/code-block";
import { DataTable } from "@/components/ui/data-table";
import { Disclosure } from "@/components/ui/disclosure";
import { EmptyState } from "@/components/ui/empty-state";
import { type BadgeTone, DetailList, Stats, StatusDot } from "@/components/ui/results";
import { StatusMessage } from "@/components/ui/status-message";
import { cx } from "@/components/ui/styles";
import { TextField } from "@/components/ui/text-field";
import { groupSoaObservations, negativeCacheTtlSeconds } from "@/lib/dns/diagnostic-presentation";
import type { SoaRecord } from "@/lib/dns/diagnostic-types";
import { compareSerials } from "@/lib/dns/serial-arithmetic";
import {
  cleanDnsInput,
  DnsApiError,
  formatInterval,
  postDnsApi,
  syncUrlQuery,
} from "@/lib/dns/ui-helpers";

type SoaObservation = {
  server: { hostname: string; address: string };
  skippedReason: "checker_ipv6_unavailable" | null;
  soa: SoaRecord | null;
  authoritative: boolean;
  error: string | null;
  rawResponses: unknown;
};

type SoaResponse = {
  query: { inputName: string; zone: string };
  checkedAt: string;
  durationMs: number;
  ipv6Connectivity: boolean | null;
  observations: SoaObservation[];
  summary: {
    allAnswered: boolean;
    serialsAgree: boolean;
    newestSerial: number | null;
    differences: string[];
  };
};

function formatRname(rname: string): string {
  const clean = rname.replace(/\.$/, "");
  const dot = clean.indexOf(".");
  if (dot <= 0) return clean;
  return `${clean.slice(0, dot)}@${clean.slice(dot + 1)}`;
}

function formatBindSoa(zone: string, soa: SoaRecord): string {
  return [
    `${zone}. ${soa.ttlSeconds ?? ""} IN SOA ${soa.primaryNameserver}. ${soa.responsibleMailbox}. (`,
    `  ${soa.serial}  ; serial`,
    `  ${soa.refreshSeconds}  ; refresh (${formatInterval(soa.refreshSeconds)})`,
    `  ${soa.retrySeconds}  ; retry (${formatInterval(soa.retrySeconds)})`,
    `  ${soa.expireSeconds}  ; expire (${formatInterval(soa.expireSeconds)})`,
    `  ${soa.minimumSeconds}  ; minimum (${formatInterval(soa.minimumSeconds)})`,
    `)`,
  ].join("\n");
}

type ServerRow = {
  id: string;
  hostname: string;
  addresses: string;
  serial: string;
  statusLabel: string;
  statusTone: BadgeTone;
  statusMuted: boolean;
};

export function SoaCheckerClient() {
  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [requestError, setRequestError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<SoaResponse | null>(null);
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
      const data = await postDnsApi<SoaResponse>(
        "/api/dns/soa-checker",
        { name: normalizedName },
        controller.signal,
      );
      setResult(data);
      syncUrlQuery({ name: data.query.zone });
    } catch (caught) {
      if (controller.signal.aborted) return;
      if (caught instanceof DnsApiError && caught.status === 400) {
        setError(caught.message);
      } else {
        setRequestError(
          caught instanceof Error ? caught.message : "Couldn't complete the SOA check.",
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
    const active = result.observations.filter((obs) => !obs.skippedReason);
    const groups = groupSoaObservations(active);
    const newest = result.summary.newestSerial;
    const leadSoa =
      active.find((obs) => obs.soa && obs.soa.serial === newest)?.soa ??
      active.find((obs) => obs.soa)?.soa ??
      null;

    let syncedGroups = 0;
    const rows: ServerRow[] = groups.map((group, index) => {
      let statusLabel = "No reply";
      let statusTone: BadgeTone = "danger";
      let statusMuted = true;
      if (group.soa) {
        if (!group.authoritative) {
          statusLabel = "Non-auth";
          statusTone = "warning";
          statusMuted = false;
        } else if (newest !== null && compareSerials(group.soa.serial, newest) === "same") {
          statusLabel = "Synced";
          statusTone = "success";
          statusMuted = false;
          syncedGroups += 1;
        } else {
          statusLabel = "Behind";
          statusTone = "warning";
          statusMuted = false;
        }
      }
      return {
        id: `${group.hostname}-${index}`,
        hostname: group.hostname,
        addresses: group.addresses.join(", "),
        serial: group.soa ? String(group.soa.serial) : (group.error ?? "—"),
        statusLabel,
        statusTone,
        statusMuted,
      };
    });

    const negTtl = leadSoa ? negativeCacheTtlSeconds(leadSoa) : null;
    return { rows, syncedGroups, totalGroups: groups.length, leadSoa, negTtl };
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
        aria-label="SOA consistency result"
        className="mt-8"
      >
        <StatusMessage
          className={loading || requestError ? "mb-6" : "sr-only"}
          tone={requestError ? "danger" : "neutral"}
        >
          {loading
            ? `Querying SOA records across authoritative nameservers for ${name}…`
            : (requestError ??
              (result && derived
                ? `${result.query.zone}: serial ${result.summary.newestSerial ?? "none"}, ${derived.syncedGroups} of ${derived.totalGroups} synced.`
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
              "flex flex-col gap-6 border-t border-line pt-8 transition-opacity",
              loading && "opacity-50",
            )}
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="font-mono text-sm font-semibold text-fg">
                {result.query.zone} · SOA
              </span>
              <ActionButton
                kind="share"
                title={`SOA serial check for ${result.query.zone}`}
                variant="ghost"
              />
            </div>

            <Stats
              items={[
                {
                  label: "Serial",
                  value: (
                    <span className="font-mono text-lg text-accent-text">
                      {result.summary.newestSerial ?? "—"}
                    </span>
                  ),
                },
                {
                  label: "Sync status",
                  value: (
                    <StatusDot
                      tone={
                        result.summary.serialsAgree && result.summary.allAnswered
                          ? "success"
                          : "warning"
                      }
                    >
                      {derived.syncedGroups} / {derived.totalGroups} synced
                    </StatusDot>
                  ),
                },
                {
                  label: "Primary NS",
                  value: (
                    <span
                      className="block truncate font-mono text-sm"
                      title={derived.leadSoa?.primaryNameserver}
                    >
                      {derived.leadSoa?.primaryNameserver ?? "—"}
                    </span>
                  ),
                },
                {
                  label: "Negative TTL",
                  value: (
                    <span className="font-mono text-lg">
                      {derived.negTtl !== null ? formatInterval(derived.negTtl) : "—"}
                    </span>
                  ),
                  note:
                    derived.negTtl !== null
                      ? `${derived.negTtl.toLocaleString("en-US")}s`
                      : undefined,
                },
              ]}
            />

            <div className="grid gap-6 @3xl:grid-cols-2 @3xl:items-start">
              <DataTable
                columns={[
                  {
                    key: "hostname",
                    label: "Nameserver",
                    render: (row: ServerRow) => (
                      <div className="min-w-0">
                        <span className="block break-all font-mono text-[0.8125rem] font-medium text-fg">
                          {row.hostname}
                        </span>
                        <span className="mt-0.5 block break-all font-mono text-xs text-faint">
                          {row.addresses}
                        </span>
                      </div>
                    ),
                    value: (row: ServerRow) => row.hostname,
                  },
                  {
                    key: "serial",
                    label: "Serial",
                    type: "number",
                    render: (row: ServerRow) => (
                      <span className="tabular font-mono text-xs text-fg">{row.serial}</span>
                    ),
                    value: (row: ServerRow) => row.serial,
                  },
                  {
                    key: "status",
                    label: "Status",
                    render: (row: ServerRow) => (
                      <StatusDot muted={row.statusMuted} tone={row.statusTone}>
                        {row.statusLabel}
                      </StatusDot>
                    ),
                    value: (row: ServerRow) => row.statusLabel,
                  },
                ]}
                label={`SOA serials by nameserver for ${result.query.zone}`}
                rowKey="id"
                rows={derived.rows}
              />

              {derived.leadSoa ? (
                <DetailList
                  inline
                  items={[
                    {
                      label: "Admin (RNAME)",
                      value: formatRname(derived.leadSoa.responsibleMailbox),
                    },
                    {
                      label: "Refresh",
                      value: (
                        <span>
                          {formatInterval(derived.leadSoa.refreshSeconds)}{" "}
                          <span className="text-faint">({derived.leadSoa.refreshSeconds}s)</span>
                        </span>
                      ),
                    },
                    {
                      label: "Retry",
                      value: (
                        <span>
                          {formatInterval(derived.leadSoa.retrySeconds)}{" "}
                          <span className="text-faint">({derived.leadSoa.retrySeconds}s)</span>
                        </span>
                      ),
                    },
                    {
                      label: "Expire",
                      value: (
                        <span>
                          {formatInterval(derived.leadSoa.expireSeconds)}{" "}
                          <span className="text-faint">({derived.leadSoa.expireSeconds}s)</span>
                        </span>
                      ),
                    },
                    {
                      label: "Minimum TTL",
                      value: (
                        <span>
                          {formatInterval(derived.leadSoa.minimumSeconds)}{" "}
                          <span className="text-faint">({derived.leadSoa.minimumSeconds}s)</span>
                        </span>
                      ),
                    },
                    {
                      label: "Record TTL",
                      value:
                        derived.leadSoa.ttlSeconds !== null
                          ? `${formatInterval(derived.leadSoa.ttlSeconds)} (${derived.leadSoa.ttlSeconds}s)`
                          : "—",
                    },
                  ]}
                  mono
                />
              ) : null}
            </div>

            {result.summary.differences.length ? (
              <StatusDot tone="warning">
                Authoritative servers differ on: {result.summary.differences.join(", ")}.
              </StatusDot>
            ) : null}

            {derived.leadSoa ? (
              <Disclosure title="Zone-file SOA record">
                <CodeBlock
                  code={formatBindSoa(result.query.zone, derived.leadSoa)}
                  title={`${result.query.zone} SOA`}
                />
              </Disclosure>
            ) : null}
          </div>
        ) : null}
      </section>
    </div>
  );
}
