"use client";

import Link from "next/link";
import { type FormEvent, useEffect, useMemo, useRef, useState } from "react";
import { ActionButton } from "@/components/ui/action-button";
import { Button } from "@/components/ui/button";
import { CodeBlock } from "@/components/ui/code-block";
import { DataTable } from "@/components/ui/data-table";
import { EmptyState } from "@/components/ui/empty-state";
import { type BadgeTone, DetailList, PrimaryResult, StatusDot } from "@/components/ui/results";
import { StatusMessage } from "@/components/ui/status-message";
import { cx } from "@/components/ui/styles";
import { Tabs } from "@/components/ui/tabs";
import { TextField } from "@/components/ui/text-field";
import { lookupStatus, type StatusGroup } from "@/lib/domain/status-codes";
import type { DomainEntity, DomainRegistration } from "@/lib/domain/types";
import {
  cleanDomainInput,
  coverageLabel,
  DomainApiError,
  fetchFailureNotice,
  formatIsoDate,
  postDomainApi,
  syncDomainUrlQuery,
} from "@/lib/domain/ui-helpers";

type StatusRow = {
  id: string;
  code: string;
  meaning: string;
  stateLabel: string;
  tone: BadgeTone;
};

type NsRow = {
  id: string;
  hostname: string;
  addresses: string;
};

type ContactRow = {
  id: string;
  role: string;
  identity: string;
  detail: string;
  source: string;
};

function statusBadgeMeta(
  group: StatusGroup | null,
  removesFromDns?: boolean,
): { label: string; tone: BadgeTone } {
  if (removesFromDns) return { label: "Offline hold", tone: "danger" };
  if (group === "normal") return { label: "Normal", tone: "success" };
  if (group === "registrar_lock") return { label: "Locked", tone: "success" };
  if (group === "registry_lock") return { label: "Registry lock", tone: "warning" };
  if (group === "in_progress") return { label: "In progress", tone: "accent" };
  if (group === "lifecycle") return { label: "Lifecycle", tone: "danger" };
  return { label: "Published", tone: "neutral" };
}

function summarizeEntity(entity: DomainEntity): { identity: string; detail: string } {
  const parts = [entity.organization, entity.name].filter(Boolean);
  const identity = parts.join(" · ") || entity.handle || "Redacted / unnamed";
  const detailParts = [
    entity.email,
    entity.phone,
    [entity.stateProvince, entity.country].filter(Boolean).join(", "),
    entity.contactUri,
  ].filter(Boolean);
  return {
    identity,
    detail: detailParts.join(" · ") || "No public contact details",
  };
}

export function DomainLookupClient() {
  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [requestError, setRequestError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<DomainRegistration | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  async function runCheck(rawInput: string) {
    let cleaned: string;
    try {
      cleaned = cleanDomainInput(rawInput);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Enter a valid domain name.");
      return;
    }

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setError(null);
    setRequestError(null);
    setLoading(true);
    syncDomainUrlQuery({ name: cleaned });

    try {
      const data = await postDomainApi<DomainRegistration>(
        "/api/domain/lookup",
        { name: cleaned, includeRegistrar: true },
        controller.signal,
      );
      if (controller.signal.aborted) return;
      setResult(data);
    } catch (caught) {
      if (controller.signal.aborted) return;
      setResult(null);
      setRequestError(
        caught instanceof DomainApiError
          ? caught.message
          : "Couldn't complete the registration lookup right now.",
      );
    } finally {
      if (!controller.signal.aborted) setLoading(false);
    }
  }
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const initialName = params.get("name")?.trim();
    if (initialName) {
      setName(initialName);
      void runCheck(initialName);
    }
    return () => abortRef.current?.abort();
  }, []);

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    void runCheck(name);
  }

  const derived = useMemo(() => {
    if (!result) return null;
    const failure = fetchFailureNotice(result.status, result.query.unicode, result.query.tld);
    const transferLocked = result.statuses.some(
      (s) => s.rdap === "client transfer prohibited" || s.rdap === "server transfer prohibited",
    );

    const statusRows: StatusRow[] = result.statuses.map((s, index) => {
      const meta = lookupStatus(s.rdap);
      const badge = statusBadgeMeta(meta?.group ?? null, meta?.removesFromDns);
      return {
        id: `${s.rdap}-${index}`,
        code: s.epp ?? s.rdap,
        meaning: meta?.meaning ?? "Custom or registry-specific status code.",
        stateLabel: badge.label,
        tone: badge.tone,
      };
    });

    const nsRows: NsRow[] = result.nameservers.map((ns, index) => ({
      id: `${ns.hostname}-${index}`,
      hostname: ns.hostname,
      addresses: ns.addresses.length ? ns.addresses.join(", ") : "—",
    }));

    const contactRows: ContactRow[] = result.entities.map((entity, index) => {
      const summary = summarizeEntity(entity);
      return {
        id: `entity-${index}`,
        role: entity.roles.join(", ") || "entity",
        identity: summary.identity,
        detail: summary.detail,
        source: entity.source,
      };
    });

    const rawText = JSON.stringify(
      {
        registry: result.registryFetch?.body ?? null,
        ...(result.registrarFetch?.body ? { registrar: result.registrarFetch.body } : {}),
      },
      null,
      2,
    );

    const rawLanguage = "json";

    return { failure, transferLocked, statusRows, nsRows, contactRows, rawText, rawLanguage };
  }, [result]);

  return (
    <div className="flex flex-col">
      <form
        className="grid gap-3 @2xl:grid-cols-[minmax(0,1fr)_auto] @2xl:items-start"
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
          value={name}
        />
        <Button className="@2xl:mt-[1.625rem]" disabled={loading} type="submit" variant="primary">
          Lookup
        </Button>
      </form>

      <section aria-label="Registration lookup results" className="mt-8">
        <StatusMessage className="mb-4" tone={requestError ? "danger" : "neutral"}>
          {loading
            ? `Fetching live registration record for ${name}…`
            : (requestError ??
              (result
                ? result.status === "registered"
                  ? `${result.query.unicode}: registered${result.registrar.name ? ` at ${result.registrar.name}` : ""}.`
                  : `${result.query.unicode}: ${result.status.replace("_", " ")}.`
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

        {result && derived?.failure ? (
          <EmptyState
            description={derived.failure.detail}
            kind="error"
            title={derived.failure.title}
          />
        ) : null}

        {result && result.status === "not_registered" ? (
          <EmptyState
            action={
              <Link
                className="text-sm text-accent underline-offset-4 hover:underline"
                href={`/domain-availability?name=${encodeURIComponent(result.query.unicode)}`}
              >
                Check availability &amp; sibling TLDs →
              </Link>
            }
            description={`No active registration exists for ${result.query.unicode} in ${coverageLabel(result)}.`}
            kind="empty"
            title="Domain is not registered"
          />
        ) : null}

        {result && result.status === "registered" && derived ? (
          <div
            className={cx(
              "grid gap-10 border-t border-line pt-8 transition-opacity @3xl:grid-cols-[18rem_minmax(0,1fr)] @3xl:gap-12",
              loading && "opacity-50",
            )}
          >
            <div className="flex min-w-0 flex-col gap-5">
              <div className="flex items-center justify-between gap-2">
                <span className="truncate font-mono text-sm font-semibold text-fg">
                  {result.query.unicode}
                </span>
                <ActionButton
                  kind="share"
                  title={`RDAP / WHOIS record for ${result.query.unicode}`}
                  variant="ghost"
                />
              </div>

              <PrimaryResult
                label="Registrar"
                lead={result.registrar.ianaId ? `IANA ID ${result.registrar.ianaId}` : undefined}
                tone="accent"
                value={
                  <span className="block text-2xl leading-tight md:text-[1.75rem]">
                    {result.registrar.name ?? "Not published"}
                  </span>
                }
              />

              <DetailList
                inline
                items={[
                  {
                    label: "Created",
                    value: (
                      <span className="font-mono">{formatIsoDate(result.registrationDate)}</span>
                    ),
                  },
                  {
                    label: "Updated",
                    value: (
                      <span className="font-mono">{formatIsoDate(result.lastChangedDate)}</span>
                    ),
                  },
                  {
                    label: "Expires",
                    value: (
                      <span className="font-mono">{formatIsoDate(result.registryExpiryDate)}</span>
                    ),
                  },
                  {
                    label: "DNSSEC",
                    value:
                      result.dnssecSigned === true ? (
                        <StatusDot tone="success">
                          Signed
                          {result.dsRecordCount ? ` (${result.dsRecordCount} DS)` : ""}
                        </StatusDot>
                      ) : result.dnssecSigned === false ? (
                        <StatusDot muted>Unsigned</StatusDot>
                      ) : (
                        <span className="text-muted">Not published</span>
                      ),
                  },
                  {
                    label: "Transfer lock",
                    value: (
                      <StatusDot tone={derived.transferLocked ? "success" : "warning"}>
                        {derived.transferLocked ? "Locked" : "Not locked"}
                      </StatusDot>
                    ),
                  },
                  {
                    label: "Source",
                    value: coverageLabel(result),
                  },
                ]}
              />

              <div className="flex flex-wrap gap-x-4 gap-y-1.5 text-xs">
                <Link
                  className="text-muted underline-offset-4 hover:text-fg hover:underline"
                  href={`/dnssec-checker?name=${encodeURIComponent(result.query.unicode)}`}
                >
                  Validate DNSSEC →
                </Link>
                <Link
                  className="text-muted underline-offset-4 hover:text-fg hover:underline"
                  href={`/transfer-readiness?name=${encodeURIComponent(result.query.unicode)}`}
                >
                  Transfer check →
                </Link>
              </div>
            </div>

            <div className="min-w-0">
              <Tabs
                label="Registration record sections"
                items={[
                  {
                    id: "epp",
                    label: (
                      <span>
                        EPP status{" "}
                        <span className="ml-1 font-mono text-xs text-faint">
                          {derived.statusRows.length}
                        </span>
                      </span>
                    ),
                    content: derived.statusRows.length ? (
                      <DataTable
                        columns={[
                          {
                            key: "code",
                            label: "EPP code",
                            render: (row: StatusRow) => (
                              <span className="font-mono text-xs font-medium text-fg">
                                {row.code}
                              </span>
                            ),
                            value: (row: StatusRow) => row.code,
                          },
                          {
                            key: "meaning",
                            label: "Meaning",
                            render: (row: StatusRow) => (
                              <span className="text-xs leading-relaxed text-muted">
                                {row.meaning}
                              </span>
                            ),
                            value: (row: StatusRow) => row.meaning,
                          },
                          {
                            key: "state",
                            label: "State",
                            render: (row: StatusRow) => (
                              <StatusDot className="whitespace-nowrap" tone={row.tone}>
                                {row.stateLabel}
                              </StatusDot>
                            ),
                            value: (row: StatusRow) => row.stateLabel,
                          },
                        ]}
                        label={`EPP status codes for ${result.query.unicode}`}
                        rowKey="id"
                        rows={derived.statusRows}
                      />
                    ) : (
                      <EmptyState
                        description="This registry did not return any EPP status flags."
                        kind="empty"
                        title="No status codes published"
                      />
                    ),
                  },
                  {
                    id: "ns",
                    label: (
                      <span>
                        Nameservers{" "}
                        <span className="ml-1 font-mono text-xs text-faint">
                          {derived.nsRows.length}
                        </span>
                      </span>
                    ),
                    content: (
                      <div className="flex flex-col gap-4">
                        {derived.nsRows.length ? (
                          <DataTable
                            columns={[
                              {
                                key: "hostname",
                                label: "Nameserver",
                                render: (row: NsRow) => (
                                  <span className="font-mono text-xs text-fg">{row.hostname}</span>
                                ),
                                value: (row: NsRow) => row.hostname,
                              },
                              {
                                key: "addresses",
                                label: "Glue IPs",
                                render: (row: NsRow) => (
                                  <span className="font-mono text-xs text-muted">
                                    {row.addresses}
                                  </span>
                                ),
                                value: (row: NsRow) => row.addresses,
                              },
                            ]}
                            label={`Nameservers for ${result.query.unicode}`}
                            rowKey="id"
                            rows={derived.nsRows}
                          />
                        ) : (
                          <EmptyState
                            description="No nameservers were listed in the registration record."
                            kind="empty"
                            title="No nameservers published"
                          />
                        )}
                        <Link
                          className="w-fit text-xs text-muted underline-offset-4 hover:text-fg hover:underline"
                          href={`/nameserver-checker?name=${encodeURIComponent(result.query.unicode)}`}
                        >
                          Check live nameserver delegation &amp; reachability →
                        </Link>
                      </div>
                    ),
                  },
                  {
                    id: "contacts",
                    label: (
                      <span>
                        Contacts{" "}
                        <span className="ml-1 font-mono text-xs text-faint">
                          {derived.contactRows.length}
                        </span>
                      </span>
                    ),
                    content: (
                      <div className="flex flex-col gap-4">
                        {derived.contactRows.length ? (
                          <DataTable
                            columns={[
                              {
                                key: "role",
                                label: "Role",
                                render: (row: ContactRow) => (
                                  <span className="font-mono text-xs capitalize text-fg">
                                    {row.role}
                                  </span>
                                ),
                                value: (row: ContactRow) => row.role,
                              },
                              {
                                key: "identity",
                                label: "Entity",
                                render: (row: ContactRow) => (
                                  <span className="text-xs font-medium text-fg">
                                    {row.identity}
                                  </span>
                                ),
                                value: (row: ContactRow) => row.identity,
                              },
                              {
                                key: "detail",
                                label: "Contact",
                                render: (row: ContactRow) => (
                                  <span className="break-all text-xs text-muted">{row.detail}</span>
                                ),
                                value: (row: ContactRow) => row.detail,
                              },
                            ]}
                            label={`Contact entities for ${result.query.unicode}`}
                            rowKey="id"
                            rows={derived.contactRows}
                          />
                        ) : (
                          <EmptyState
                            description="This registry did not include contact entities in its public response."
                            kind="empty"
                            title="No public contacts listed"
                          />
                        )}
                        {result.redactions.length ? (
                          <p className="text-xs text-muted">
                            Redacted fields (RFC 9537):{" "}
                            {result.redactions.map((r) => r.field).join(", ")}.
                          </p>
                        ) : null}
                      </div>
                    ),
                  },
                  {
                    id: "raw",
                    label: result.registryFetch?.protocol === "whois" ? "Parsed WHOIS" : "Raw RDAP",
                    content: (
                      <CodeBlock
                        code={derived.rawText}
                        language={derived.rawLanguage}
                        maxHeight="28rem"
                        title={result.registryFetch?.url ?? coverageLabel(result)}
                      />
                    ),
                  },
                ]}
              />
            </div>
          </div>
        ) : null}
      </section>
    </div>
  );
}
