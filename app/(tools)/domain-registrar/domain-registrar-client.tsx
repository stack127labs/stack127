"use client";

import Link from "next/link";
import { type FormEvent, useEffect, useMemo, useRef, useState } from "react";
import { ActionButton } from "@/components/ui/action-button";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { DetailList, PrimaryResult, StatusDot } from "@/components/ui/results";
import { StatusMessage } from "@/components/ui/status-message";
import { cx } from "@/components/ui/styles";
import { TextField } from "@/components/ui/text-field";
import type { DomainRegistration } from "@/lib/domain/types";
import {
  cleanDomainInput,
  coverageLabel,
  DomainApiError,
  fetchFailureNotice,
  formatIsoDate,
  formatPhone,
  postDomainApi,
  safeExternalUrl,
  syncDomainUrlQuery,
} from "@/lib/domain/ui-helpers";

export function DomainRegistrarClient() {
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
          : "Couldn't complete the registrar lookup right now.",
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
    const hasStatuses = result.statuses.length > 0;
    const isLocked = result.statuses.some(
      (s) => s.rdap === "client transfer prohibited" || s.rdap === "server transfer prohibited",
    );
    const failure = fetchFailureNotice(result.status, result.query.unicode, result.query.tld);
    const siteLink = safeExternalUrl(result.registrar.url);
    const abusePhone = formatPhone(result.registrar.abusePhone);
    const idLabel = result.query.tldType === "country-code" ? "Registrar ID" : "IANA ID";
    const sourceLabel =
      result.registrarFetch?.status === "registered"
        ? "Registry + Registrar RDAP"
        : result.registryFetch?.protocol === "whois"
          ? "Live WHOIS"
          : "Live RDAP";
    return { hasStatuses, isLocked, failure, siteLink, abusePhone, idLabel, sourceLabel };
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

      <section aria-label="Registrar lookup results" className="mt-8">
        <StatusMessage className="mb-4" tone={requestError ? "danger" : "neutral"}>
          {loading
            ? `Looking up registrar for ${name}…`
            : (requestError ??
              (result
                ? result.status === "registered"
                  ? `${result.query.unicode}: ${result.registrar.name ?? "registrar not published"}.`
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
            description={`${result.query.unicode} has no current registration record in ${coverageLabel(result)}, so there is no sponsoring registrar.`}
            kind="empty"
            title="Domain is not registered"
          />
        ) : null}

        {result && result.status === "registered" && derived ? (
          <div
            className={cx(
              "grid gap-10 border-t border-line pt-8 transition-opacity @3xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] @3xl:gap-12",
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
                  title={`Registrar for ${result.query.unicode}`}
                  variant="ghost"
                />
              </div>

              <PrimaryResult
                label="Sponsoring registrar"
                lead={
                  result.registrar.name
                    ? `Domain is managed and renewed here.`
                    : "The registry did not publish a registrar name for this domain."
                }
                tone={result.registrar.name ? "accent" : "neutral"}
                value={result.registrar.name ?? "Not published"}
              />

              <DetailList
                inline
                items={[
                  {
                    label: derived.idLabel,
                    value: (
                      <span className="font-mono">
                        {result.registrar.ianaId ?? "Not published"}
                      </span>
                    ),
                  },
                  {
                    label: "Website",
                    value: derived.siteLink ? (
                      <a
                        className="text-fg underline-offset-4 hover:text-accent hover:underline"
                        href={derived.siteLink.href}
                        rel="noopener noreferrer"
                        target="_blank"
                      >
                        {derived.siteLink.label} ↗
                      </a>
                    ) : (
                      <span className="text-muted">Not published</span>
                    ),
                  },
                  {
                    label: "Expires",
                    value: (
                      <span className="font-mono">{formatIsoDate(result.registryExpiryDate)}</span>
                    ),
                  },
                  {
                    label: "Transfer lock",
                    value: derived.hasStatuses ? (
                      <StatusDot tone={derived.isLocked ? "success" : "warning"}>
                        {derived.isLocked ? "Locked" : "Not locked"}
                      </StatusDot>
                    ) : (
                      <StatusDot muted>Unknown</StatusDot>
                    ),
                  },
                ]}
              />

              <div className="flex flex-wrap gap-4 text-xs">
                <Link
                  className="text-muted underline-offset-4 hover:text-fg hover:underline"
                  href={`/transfer-readiness?name=${encodeURIComponent(result.query.unicode)}`}
                >
                  Transfer readiness →
                </Link>
                <Link
                  className="text-muted underline-offset-4 hover:text-fg hover:underline"
                  href={`/domain-lookup?name=${encodeURIComponent(result.query.unicode)}`}
                >
                  Full WHOIS / RDAP →
                </Link>
              </div>
            </div>

            <div className="flex min-w-0 flex-col gap-5">
              <h2 className="text-sm font-medium text-fg">Abuse &amp; registry</h2>

              <DetailList
                inline
                items={[
                  {
                    label: "Abuse email",
                    value: result.registrar.abuseEmail ? (
                      <span className="break-all font-mono text-xs">
                        {result.registrar.abuseEmail}
                      </span>
                    ) : (
                      <span className="text-muted">Not published</span>
                    ),
                  },
                  {
                    label: "Abuse phone",
                    value: derived.abusePhone ? (
                      <span className="font-mono text-xs">{derived.abusePhone}</span>
                    ) : (
                      <span className="text-muted">Not published</span>
                    ),
                  },
                  {
                    label: "Registry",
                    value: coverageLabel(result),
                  },
                  {
                    label: "Source",
                    value: derived.sourceLabel,
                  },
                  {
                    label: "Check time",
                    value: <span className="font-mono">{result.durationMs} ms</span>,
                  },
                ]}
              />

              {result.registrar.abuseEmail || derived.abusePhone ? (
                <div className="flex flex-wrap gap-2">
                  {result.registrar.abuseEmail ? (
                    <ActionButton
                      kind="copy"
                      label="Copy abuse email"
                      text={result.registrar.abuseEmail}
                      variant="secondary"
                    />
                  ) : null}
                  {derived.abusePhone ? (
                    <ActionButton
                      kind="copy"
                      label="Copy abuse phone"
                      text={derived.abusePhone}
                      variant="secondary"
                    />
                  ) : null}
                </div>
              ) : null}

              {result.query.reduced ? (
                <p className="text-xs text-muted">
                  Looked up registrable domain{" "}
                  <code className="font-mono">{result.query.unicode}</code> from{" "}
                  <code className="font-mono">{result.query.input}</code>.
                </p>
              ) : null}
            </div>
          </div>
        ) : null}
      </section>
    </div>
  );
}
