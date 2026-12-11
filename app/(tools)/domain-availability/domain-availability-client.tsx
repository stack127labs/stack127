"use client";

import Link from "next/link";
import { type FormEvent, useEffect, useMemo, useRef, useState } from "react";
import { ActionButton } from "@/components/ui/action-button";
import { Button } from "@/components/ui/button";
import { DataTable } from "@/components/ui/data-table";
import { EmptyState } from "@/components/ui/empty-state";
import { type BadgeTone, DetailList, PrimaryResult, StatusDot } from "@/components/ui/results";
import { StatusMessage } from "@/components/ui/status-message";
import { cx } from "@/components/ui/styles";
import { TextField } from "@/components/ui/text-field";
import type { MultiTldResult, MultiTldRow } from "@/lib/domain/multi-tld-shared";
import type { DomainRegistration } from "@/lib/domain/types";
import {
  cleanDomainInput,
  coverageLabel,
  DomainApiError,
  fetchFailureNotice,
  formatIsoDate,
  postDomainApi,
  syncDomainUrlQuery,
} from "@/lib/domain/ui-helpers";

const SIBLING_TLDS = ["com", "dev", "io", "app", "org", "net"] as const;

type SiblingTableRow = {
  id: string;
  domain: string;
  isQueried: boolean;
  state: MultiTldRow["state"];
  source: string;
  registrar: string | null;
};

function bareLabelFrom(result: DomainRegistration): string | null {
  const suffixWithDot = `.${result.query.suffix}`;
  if (!result.query.domain.endsWith(suffixWithDot)) return null;
  const label = result.query.domain.slice(0, -suffixWithDot.length);
  if (!label || label.includes(".")) return null;
  return label;
}

export function DomainAvailabilityClient() {
  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [requestError, setRequestError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [siblingsLoading, setSiblingsLoading] = useState(false);
  const [result, setResult] = useState<DomainRegistration | null>(null);
  const [siblings, setSiblings] = useState<MultiTldResult | null>(null);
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
    setSiblings(null);
    setSiblingsLoading(false);
    syncDomainUrlQuery({ name: cleaned });

    try {
      const data = await postDomainApi<DomainRegistration>(
        "/api/domain/lookup",
        { name: cleaned, includeRegistrar: false },
        controller.signal,
      );
      if (controller.signal.aborted) return;
      setResult(data);
      setLoading(false);

      // Auto-check sibling TLDs for single-label domains so taken names surface open alternatives.
      const label = bareLabelFrom(data);
      if (label) {
        const tlds = [
          data.query.tld,
          ...SIBLING_TLDS.filter((tld) => tld !== data.query.tld),
        ].slice(0, 6);
        setSiblingsLoading(true);
        postDomainApi<MultiTldResult>(
          "/api/domain/multi-tld",
          { name: label, tlds },
          controller.signal,
        )
          .then((multi) => {
            if (!controller.signal.aborted) setSiblings(multi);
          })
          .catch(() => {
            // Sibling check is best-effort; never fail the primary verdict.
          })
          .finally(() => {
            if (!controller.signal.aborted) setSiblingsLoading(false);
          });
      }
    } catch (caught) {
      if (controller.signal.aborted) return;
      setResult(null);
      setSiblings(null);
      setRequestError(
        caught instanceof DomainApiError
          ? caught.message
          : "Couldn't reach the registry right now. Try again in a moment.",
      );
      setLoading(false);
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

  const verdict = useMemo<{ label: string; tone: BadgeTone; lead: string } | null>(() => {
    if (!result) return null;
    if (result.status === "not_registered") {
      return {
        label: "Available",
        tone: "success",
        lead: "No active registration record in this registry. Confirm standard vs premium pricing at your registrar.",
      };
    }
    if (result.status === "registered") {
      return {
        label: "Registered",
        tone: "neutral",
        lead: result.registrar.name
          ? `Currently registered via ${result.registrar.name}.`
          : "An active registration record exists in the registry.",
      };
    }
    const notice = fetchFailureNotice(result.status, result.query.unicode, result.query.tld);
    return {
      label: "Couldn't verify",
      tone: "warning",
      lead: notice?.detail ?? "The registry did not return a clear availability answer.",
    };
  }, [result]);

  const siblingRows = useMemo<SiblingTableRow[]>(() => {
    if (!result) return [];
    const primaryRow: SiblingTableRow = {
      id: result.query.domain,
      domain: result.query.unicode,
      isQueried: true,
      state:
        result.status === "not_registered"
          ? "not_registered"
          : result.status === "registered"
            ? "registered"
            : result.status === "no_service"
              ? "cannot_check"
              : "check_failed",
      source: result.coverage.operator ?? result.coverage.host ?? "RDAP",
      registrar: result.registrar.name,
    };
    if (!siblings) return [primaryRow];
    const otherRows = siblings.rows
      .filter((row) => row.domain !== result.query.domain)
      .map<SiblingTableRow>((row) => ({
        id: row.domain,
        domain:
          siblings.unicode && siblings.unicode !== siblings.name
            ? `${siblings.unicode}.${row.tld}`
            : row.domain,
        isQueried: false,
        state: row.state,
        source: row.sourceHost ?? (row.coverageSource === "none" ? "No service" : "RDAP"),
        registrar: row.registrar,
      }));
    const list = [primaryRow, ...otherRows];
    return list.sort((a, b) => {
      if (a.isQueried !== b.isQueried) return a.isQueried ? -1 : 1;
      const rank = (s: MultiTldRow["state"]) =>
        s === "not_registered" ? 0 : s === "registered" ? 1 : 2;
      return rank(a.state) - rank(b.state);
    });
  }, [result, siblings]);

  const labelForMore = result ? bareLabelFrom(result) : null;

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
          placeholder="myhomelab.dev"
          spellCheck={false}
          value={name}
        />
        <Button className="@2xl:mt-[1.625rem]" disabled={loading} type="submit" variant="primary">
          Check
        </Button>
      </form>

      <section aria-label="Availability results" className="mt-8">
        <StatusMessage className="mb-4" tone={requestError ? "danger" : "neutral"}>
          {loading
            ? `Checking live registry record for ${name}…`
            : (requestError ??
              (result && verdict ? `${result.query.unicode}: ${verdict.label}.` : ""))}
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

        {result && verdict ? (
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
                  title={`Availability for ${result.query.unicode}`}
                  variant="ghost"
                />
              </div>

              <PrimaryResult
                label="Registry status"
                lead={verdict.lead}
                tone={verdict.tone}
                value={verdict.label}
              />

              <DetailList
                inline
                items={[
                  {
                    label: result.registryFetch?.protocol === "whois" ? "WHOIS" : "RDAP",
                    value: (
                      <StatusDot
                        muted={result.status === "registered"}
                        tone={
                          result.status === "not_registered"
                            ? "success"
                            : result.status === "registered"
                              ? "neutral"
                              : "warning"
                        }
                      >
                        {result.registryFetch?.httpStatus
                          ? `${result.registryFetch.httpStatus} ${result.status === "not_registered" ? "Not found" : result.status === "registered" ? "Found" : "Error"}`
                          : result.status === "not_registered"
                            ? "Not found"
                            : result.status === "registered"
                              ? "Record found"
                              : result.status.replace("_", " ")}
                      </StatusDot>
                    ),
                  },
                  {
                    label: "Registry",
                    value: coverageLabel(result),
                  },
                  ...(result.status === "registered"
                    ? [
                        {
                          label: "Registrar",
                          value: result.registrar.name ?? "Not published",
                        },
                        {
                          label: "Expires",
                          value: (
                            <span className="font-mono">
                              {formatIsoDate(result.registryExpiryDate)}
                            </span>
                          ),
                        },
                      ]
                    : []),
                  {
                    label: "Check time",
                    value: <span className="font-mono">{result.durationMs} ms</span>,
                  },
                ]}
              />

              {result.query.reduced ? (
                <p className="text-xs text-muted">
                  Checked registrable domain{" "}
                  <code className="font-mono">{result.query.unicode}</code> from{" "}
                  <code className="font-mono">{result.query.input}</code>.
                </p>
              ) : null}

              {result.status === "registered" ? (
                <div className="flex flex-wrap gap-4 text-xs">
                  <Link
                    className="text-muted underline-offset-4 hover:text-fg hover:underline"
                    href={`/domain-lookup?name=${encodeURIComponent(result.query.unicode)}`}
                  >
                    Full WHOIS / RDAP →
                  </Link>
                  <Link
                    className="text-muted underline-offset-4 hover:text-fg hover:underline"
                    href={`/domain-expiry?name=${encodeURIComponent(result.query.unicode)}`}
                  >
                    Expiry timeline →
                  </Link>
                </div>
              ) : null}
            </div>

            <div className="flex min-w-0 flex-col gap-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-medium text-fg">
                  Sibling extensions
                  {siblingsLoading ? (
                    <span className="ml-2 text-xs font-normal text-muted">checking…</span>
                  ) : null}
                </h2>
                {labelForMore ? (
                  <Link
                    className="text-xs text-muted underline-offset-4 hover:text-fg hover:underline"
                    href={`/multi-tld-availability?name=${encodeURIComponent(labelForMore)}`}
                  >
                    Check up to 12 TLDs →
                  </Link>
                ) : null}
              </div>

              <DataTable
                columns={[
                  {
                    key: "domain",
                    label: "Domain",
                    render: (row: SiblingTableRow) => (
                      <span
                        className={cx(
                          "font-mono text-[0.8125rem]",
                          row.isQueried ? "font-semibold text-fg" : "text-fg",
                        )}
                      >
                        {row.domain}
                      </span>
                    ),
                    value: (row: SiblingTableRow) => row.domain,
                  },
                  {
                    key: "status",
                    label: "Status",
                    render: (row: SiblingTableRow) =>
                      row.state === "not_registered" ? (
                        <StatusDot className="whitespace-nowrap" tone="success">
                          Available
                        </StatusDot>
                      ) : row.state === "registered" ? (
                        <StatusDot className="whitespace-nowrap" muted>
                          Taken
                        </StatusDot>
                      ) : (
                        <StatusDot className="whitespace-nowrap" tone="warning">
                          {row.state === "cannot_check" ? "No service" : "Retry"}
                        </StatusDot>
                      ),
                    value: (row: SiblingTableRow) => row.state,
                  },
                  {
                    key: "source",
                    label: "Source",
                    render: (row: SiblingTableRow) => (
                      <span className="text-xs text-muted">
                        {row.registrar ? `${row.registrar}` : row.source}
                      </span>
                    ),
                    value: (row: SiblingTableRow) => row.registrar ?? row.source,
                  },
                  {
                    key: "action",
                    label: "Inspect",
                    className: "text-right",
                    render: (row: SiblingTableRow) =>
                      row.state === "registered" ? (
                        <Link
                          className="whitespace-nowrap text-xs text-muted underline-offset-4 hover:text-fg hover:underline"
                          href={`/domain-lookup?name=${encodeURIComponent(row.domain)}`}
                        >
                          WHOIS →
                        </Link>
                      ) : (
                        <span className="text-xs text-faint">—</span>
                      ),
                    value: (row: SiblingTableRow) => row.state,
                  },
                ]}
                label={`Availability across extensions for ${result.query.unicode}`}
                rowKey="id"
                rows={siblingRows}
              />
            </div>
          </div>
        ) : null}
      </section>
    </div>
  );
}
