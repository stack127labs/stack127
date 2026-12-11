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
import type { DomainReport, ReportFindingState } from "@/lib/domain/report";
import {
  cleanDomainInput,
  coverageLabel,
  DomainApiError,
  formatAgeHeadline,
  formatIsoDate,
  postDomainApi,
  syncDomainUrlQuery,
} from "@/lib/domain/ui-helpers";

type FindingRow = {
  id: string;
  title: string;
  state: ReportFindingState;
  detail: string;
  evidence: string | null;
  toolHref: string | null;
  toolLabel: string | null;
};

type NsSyncRow = {
  id: string;
  hostname: string;
  inRegistry: boolean;
  inParent: boolean;
  inZone: boolean;
};

function stateMeta(state: ReportFindingState): { label: string; tone: BadgeTone } {
  if (state === "attention") return { label: "Attention", tone: "warning" };
  if (state === "decide") return { label: "Check", tone: "accent" };
  return { label: "OK", tone: "success" };
}

function buildMarkdownReport(report: DomainReport): string {
  const reg = report.registration;
  const domain = reg?.query.unicode ?? report.delegation?.zone ?? "domain";
  const lines = [
    `# Domain Report: ${domain}`,
    "",
    `- **Summary:** ${report.summary}`,
    `- **Checked at:** ${report.checkedAt}`,
    `- **Checks run:** ${report.ranChecks.join(", ") || "None"}`,
  ];
  if (reg?.status === "registered") {
    lines.push(
      "",
      "## Registration",
      `- **Registrar:** ${reg.registrar.name ?? "Not published"}${reg.registrar.ianaId ? ` (IANA ${reg.registrar.ianaId})` : ""}`,
      `- **Created:** ${formatIsoDate(reg.registrationDate)}`,
      `- **Updated:** ${formatIsoDate(reg.lastChangedDate)}`,
      `- **Expires:** ${formatIsoDate(reg.registryExpiryDate)}`,
      `- **DNSSEC:** ${reg.dnssecSigned === true ? `Signed (${reg.dsRecordCount ?? 0} DS)` : reg.dnssecSigned === false ? "Unsigned" : "Not published"}`,
      `- **Statuses:** ${reg.statuses.map((s) => s.epp ?? s.rdap).join(", ") || "None"}`,
      `- **Source:** ${coverageLabel(reg)}`,
    );
  }
  if (report.findings.length) {
    lines.push("", "## Findings");
    for (const f of report.findings) {
      lines.push(
        `- **[${f.state.toUpperCase()}] ${f.title}:** ${f.detail}${f.evidence ? ` (\`${f.evidence}\`)` : ""}`,
      );
    }
  }
  if (report.skippedChecks.length) {
    lines.push("", "## Skipped checks");
    for (const skip of report.skippedChecks) {
      lines.push(`- **${skip.name}:** ${skip.reason}`);
    }
  }
  return lines.join("\n");
}

export function DomainReportClient() {
  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [requestError, setRequestError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<DomainReport | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  async function runReport(rawInput: string) {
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
      const data = await postDomainApi<DomainReport>(
        "/api/domain/report",
        { name: cleaned },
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
          : "Couldn't run the domain report right now.",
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
      void runReport(initialName);
    }
    return () => abortRef.current?.abort();
  }, []);

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    void runReport(name);
  }

  const derived = useMemo(() => {
    if (!result) return null;
    const reg = result.registration;
    const del = result.delegation;
    const domain = reg?.query.unicode ?? del?.zone ?? name;
    const attentionCount = result.findings.filter((f) => f.state === "attention").length;
    const transferLocked = Boolean(
      reg?.statuses.some(
        (s) => s.rdap === "client transfer prohibited" || s.rdap === "server transfer prohibited",
      ),
    );
    const age = reg?.registrationDate ? formatAgeHeadline(reg.registrationDate) : null;

    const findingRows: FindingRow[] = [...result.findings]
      .sort((a, b) => {
        const order = { attention: 0, decide: 1, context: 2 };
        return order[a.state] - order[b.state];
      })
      .map((f, index) => ({
        id: `${f.id}-${index}`,
        title: f.title,
        state: f.state,
        detail: f.detail,
        evidence: f.evidence,
        toolHref:
          f.tool && f.tool.href !== "/epp-status-codes"
            ? `${f.tool.href}?name=${encodeURIComponent(domain)}`
            : null,
        toolLabel: f.tool?.label ?? null,
      }));

    const regNs = new Set(
      (reg?.nameservers ?? []).map((ns) => ns.hostname.toLowerCase().replace(/\.$/, "")),
    );
    const parentNs = new Set(
      (del?.parentDelegatedNameservers ?? []).map((h) => h.toLowerCase().replace(/\.$/, "")),
    );
    const zoneNs = new Set(
      (del?.childPublishedNameservers ?? []).map((h) => h.toLowerCase().replace(/\.$/, "")),
    );
    const allHosts = [...new Set([...regNs, ...parentNs, ...zoneNs])].sort();
    const nsSyncRows: NsSyncRow[] = allHosts.map((host) => ({
      id: host,
      hostname: host,
      inRegistry: regNs.has(host),
      inParent: parentNs.has(host),
      inZone: zoneNs.has(host),
    }));

    const markdown = buildMarkdownReport(result);

    let headline: string;
    let tone: BadgeTone;
    if (result.ranChecks.length === 0) {
      headline = "Unavailable";
      tone = "danger";
    } else if (reg?.status === "not_registered") {
      headline = "Not registered";
      tone = "neutral";
    } else if (result.skippedChecks.length > 0) {
      headline =
        attentionCount > 0
          ? `${attentionCount} ${attentionCount === 1 ? "item" : "items"} · Partial`
          : "Partial";
      tone = "warning";
    } else if (attentionCount === 0) {
      headline = "All clear";
      tone = "success";
    } else {
      headline = `${attentionCount} ${attentionCount === 1 ? "item" : "items"}`;
      tone = "warning";
    }

    return {
      reg,
      del,
      domain,
      attentionCount,
      transferLocked,
      age,
      findingRows,
      nsSyncRows,
      markdown,
      headline,
      tone,
    };
  }, [result, name]);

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
          Run report
        </Button>
      </form>

      <section aria-label="Domain report results" className="mt-8">
        <StatusMessage className="mb-4" tone={requestError ? "danger" : "neutral"}>
          {loading
            ? `Running RDAP registration and live DNS delegation audit for ${name}…`
            : (requestError ?? (result ? result.summary : ""))}
        </StatusMessage>

        {requestError && !result ? (
          <EmptyState
            action={
              <Button onClick={() => void runReport(name)} variant="secondary">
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
              "grid gap-10 border-t border-line pt-8 transition-opacity @3xl:grid-cols-[18rem_minmax(0,1fr)] @3xl:gap-12",
              loading && "opacity-50",
            )}
          >
            <div className="flex min-w-0 flex-col gap-5">
              <div className="flex items-center justify-between gap-2">
                <span className="truncate font-mono text-sm font-semibold text-fg">
                  {derived.domain}
                </span>
                <ActionButton
                  kind="share"
                  title={`Domain report for ${derived.domain}`}
                  variant="ghost"
                />
              </div>

              <PrimaryResult
                label="Audit summary"
                lead={result.summary}
                tone={derived.tone}
                value={derived.headline}
              />

              <div className="flex flex-wrap gap-2">
                <ActionButton
                  kind="copy"
                  label="Copy Markdown"
                  text={derived.markdown}
                  variant="secondary"
                />
              </div>

              <DetailList
                inline
                items={[
                  {
                    label: "Registrar",
                    value: derived.reg?.registrar.name ?? "Not published",
                  },
                  {
                    label: "Age",
                    value: (
                      <span className="font-mono">{derived.age?.headline ?? "Not published"}</span>
                    ),
                  },
                  {
                    label: "Expires",
                    value: (
                      <span className="font-mono">
                        {formatIsoDate(derived.reg?.registryExpiryDate)}
                      </span>
                    ),
                  },
                  {
                    label: "DNSSEC",
                    value:
                      derived.reg?.dnssecSigned === true ? (
                        <StatusDot tone="success">Signed</StatusDot>
                      ) : derived.reg?.dnssecSigned === false ? (
                        <StatusDot muted>Unsigned</StatusDot>
                      ) : (
                        <span className="text-muted">—</span>
                      ),
                  },
                  {
                    label: "Transfer lock",
                    value:
                      derived.reg?.status === "registered" ? (
                        <StatusDot tone={derived.transferLocked ? "success" : "warning"}>
                          {derived.transferLocked ? "Locked" : "Not locked"}
                        </StatusDot>
                      ) : (
                        <span className="text-muted">—</span>
                      ),
                  },
                  {
                    label: "Audit time",
                    value: <span className="font-mono">{result.durationMs} ms</span>,
                  },
                ]}
              />

              {result.skippedChecks.length ? (
                <div className="flex flex-col gap-1.5 border-t border-line pt-4">
                  {result.skippedChecks.map((skip) => (
                    <StatusDot key={skip.name} tone="warning">
                      {skip.name}: {skip.reason}
                    </StatusDot>
                  ))}
                </div>
              ) : null}
            </div>

            <div className="min-w-0">
              <Tabs
                label="Domain report sections"
                items={[
                  {
                    id: "checks",
                    label: (
                      <span>
                        Checks{" "}
                        <span className="ml-1 font-mono text-xs text-faint">
                          {derived.findingRows.length}
                        </span>
                      </span>
                    ),
                    content: derived.findingRows.length ? (
                      <DataTable
                        columns={[
                          {
                            key: "title",
                            label: "Check",
                            render: (row: FindingRow) => (
                              <div className="min-w-0">
                                <span className="block text-sm font-medium text-fg">
                                  {row.title}
                                </span>
                                <span className="mt-0.5 block text-xs leading-relaxed text-muted">
                                  {row.detail}
                                </span>
                                {row.toolHref && row.toolLabel ? (
                                  <Link
                                    className="mt-1 inline-block text-xs text-accent-text underline-offset-4 hover:underline"
                                    href={row.toolHref}
                                  >
                                    Open {row.toolLabel} →
                                  </Link>
                                ) : null}
                              </div>
                            ),
                            value: (row: FindingRow) => row.title,
                          },
                          {
                            key: "state",
                            label: "Status",
                            render: (row: FindingRow) => {
                              const meta = stateMeta(row.state);
                              return (
                                <StatusDot className="whitespace-nowrap" tone={meta.tone}>
                                  {meta.label}
                                </StatusDot>
                              );
                            },
                            value: (row: FindingRow) => row.state,
                          },
                          {
                            key: "evidence",
                            label: "Evidence",
                            hideBelow: "md",
                            render: (row: FindingRow) => (
                              <span className="break-all font-mono text-xs text-muted">
                                {row.evidence ?? "—"}
                              </span>
                            ),
                            value: (row: FindingRow) => row.evidence ?? "",
                          },
                        ]}
                        label={`Audit checks for ${derived.domain}`}
                        rowKey="id"
                        rows={derived.findingRows}
                      />
                    ) : (
                      <EmptyState
                        description={result.summary}
                        kind="empty"
                        title="No audit findings"
                      />
                    ),
                  },
                  {
                    id: "registration",
                    label: "Registration",
                    content:
                      derived.reg?.status === "registered" ? (
                        <DetailList
                          items={[
                            {
                              label: "Domain",
                              value: <span className="font-mono">{derived.reg.query.unicode}</span>,
                            },
                            {
                              label: "Registrar",
                              value: derived.reg.registrar.name
                                ? `${derived.reg.registrar.name}${derived.reg.registrar.ianaId ? ` (IANA ${derived.reg.registrar.ianaId})` : ""}`
                                : "Not published",
                            },
                            {
                              label: "Created",
                              value: (
                                <span className="font-mono">
                                  {formatIsoDate(derived.reg.registrationDate)}
                                </span>
                              ),
                            },
                            {
                              label: "Updated",
                              value: (
                                <span className="font-mono">
                                  {formatIsoDate(derived.reg.lastChangedDate)}
                                </span>
                              ),
                            },
                            {
                              label: "Registry expiry",
                              value: (
                                <span className="font-mono">
                                  {formatIsoDate(derived.reg.registryExpiryDate)}
                                </span>
                              ),
                            },
                            {
                              label: "EPP statuses",
                              value: (
                                <span className="font-mono text-xs">
                                  {derived.reg.statuses.map((s) => s.epp ?? s.rdap).join(", ") ||
                                    "None published"}
                                </span>
                              ),
                            },
                            {
                              label: "Source",
                              value: coverageLabel(derived.reg),
                            },
                          ]}
                        />
                      ) : (
                        <EmptyState
                          description={
                            result.registrationError ??
                            "No active registration record was returned."
                          }
                          kind="empty"
                          title="Registration details unavailable"
                        />
                      ),
                  },
                  {
                    id: "dns",
                    label: "DNS delegation",
                    content: derived.nsSyncRows.length ? (
                      <div className="flex flex-col gap-4">
                        <DataTable
                          columns={[
                            {
                              key: "hostname",
                              label: "Nameserver",
                              render: (row: NsSyncRow) => (
                                <span className="font-mono text-xs text-fg">{row.hostname}</span>
                              ),
                              value: (row: NsSyncRow) => row.hostname,
                            },
                            {
                              key: "registry",
                              label: "Registry",
                              render: (row: NsSyncRow) => (
                                <StatusDot
                                  className="whitespace-nowrap"
                                  muted={!row.inRegistry}
                                  tone={row.inRegistry ? "success" : "warning"}
                                >
                                  {row.inRegistry ? "Listed" : "Missing"}
                                </StatusDot>
                              ),
                              value: (row: NsSyncRow) => (row.inRegistry ? 1 : 0),
                            },
                            {
                              key: "parent",
                              label: "Parent TLD",
                              render: (row: NsSyncRow) => (
                                <StatusDot
                                  className="whitespace-nowrap"
                                  muted={!row.inParent}
                                  tone={row.inParent ? "success" : "warning"}
                                >
                                  {row.inParent ? "Delegated" : "Missing"}
                                </StatusDot>
                              ),
                              value: (row: NsSyncRow) => (row.inParent ? 1 : 0),
                            },
                            {
                              key: "zone",
                              label: "Live zone",
                              render: (row: NsSyncRow) => (
                                <StatusDot
                                  className="whitespace-nowrap"
                                  muted={!row.inZone}
                                  tone={row.inZone ? "success" : "warning"}
                                >
                                  {row.inZone ? "Published" : "Missing"}
                                </StatusDot>
                              ),
                              value: (row: NsSyncRow) => (row.inZone ? 1 : 0),
                            },
                          ]}
                          label={`Nameserver alignment for ${derived.domain}`}
                          rowKey="id"
                          rows={derived.nsSyncRows}
                        />
                        <Link
                          className="w-fit text-xs text-muted underline-offset-4 hover:text-fg hover:underline"
                          href={`/nameserver-checker?name=${encodeURIComponent(derived.domain)}`}
                        >
                          Open full Nameserver Delegation Checker →
                        </Link>
                      </div>
                    ) : (
                      <EmptyState
                        description={result.delegationError ?? "No live nameservers were returned."}
                        kind="empty"
                        title="Delegation data unavailable"
                      />
                    ),
                  },
                  {
                    id: "export",
                    label: "Export",
                    content: (
                      <div className="flex flex-col gap-3">
                        <div className="flex flex-wrap gap-2">
                          <ActionButton
                            data={derived.markdown}
                            filename={`${derived.domain}-report.md`}
                            kind="download"
                            label="Download .md"
                            type="text/markdown;charset=utf-8"
                            variant="secondary"
                          />
                          <ActionButton
                            data={JSON.stringify(result, null, 2)}
                            filename={`${derived.domain}-report.json`}
                            kind="download"
                            label="Download JSON"
                            type="application/json;charset=utf-8"
                            variant="secondary"
                          />
                        </div>
                        <CodeBlock
                          code={derived.markdown}
                          language="markdown"
                          maxHeight="26rem"
                          title={`${derived.domain}-report.md`}
                        />
                      </div>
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
