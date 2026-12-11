"use client";

import Link from "next/link";
import { type FormEvent, useEffect, useMemo, useRef, useState } from "react";
import { ActionButton } from "@/components/ui/action-button";
import { Button } from "@/components/ui/button";
import { Disclosure } from "@/components/ui/disclosure";
import { EmptyState } from "@/components/ui/empty-state";
import { type BadgeTone, DetailList, PrimaryResult, StatusDot } from "@/components/ui/results";
import { StatusMessage } from "@/components/ui/status-message";
import { cx } from "@/components/ui/styles";
import { TextField } from "@/components/ui/text-field";
import type { DomainEntity, DomainRegistration } from "@/lib/domain/types";
import {
  cleanDomainInput,
  coverageLabel,
  DomainApiError,
  fetchFailureNotice,
  postDomainApi,
  safeExternalUrl,
  syncDomainUrlQuery,
} from "@/lib/domain/ui-helpers";

const REDACTED_PATTERN =
  /redacted|withheld|not disclosed|data protected|statutory masking|gdpr|not published|non-public|disclosed only/i;
const PROXY_PATTERN =
  /privacy|proxy|whoisguard|domains by proxy|contact privacy|super privacy|perfect privacy|identity protect|anonymize/i;

function isPlaceholder(value: string | null | undefined): boolean {
  return Boolean(value && REDACTED_PATTERN.test(value));
}

function pickRegistrant(entities: DomainEntity[]): DomainEntity | null {
  return (
    entities.find((e) => e.roles.includes("registrant") && e.source === "registrar") ??
    entities.find((e) => e.roles.includes("registrant")) ??
    null
  );
}

export function DomainOwnerClient() {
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
          : "Couldn't complete the registrant lookup right now.",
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
    const registrant = pickRegistrant(result.entities);
    const rawOrg = registrant?.organization ?? null;
    const rawName = registrant?.name ?? null;
    const orgRedacted = isPlaceholder(rawOrg);
    const nameRedacted = isPlaceholder(rawName);
    const cleanOrg = orgRedacted ? null : rawOrg;
    const cleanName = nameRedacted ? null : rawName;
    const publicIdentity = cleanOrg || cleanName || null;
    const isProxy = Boolean(publicIdentity && PROXY_PATTERN.test(publicIdentity));
    const registrarFailed = Boolean(
      result.registrarFetch && result.registrarFetch.status !== "registered",
    );

    let headline: string;
    let statusLabel: string;
    let statusTone: BadgeTone;
    let lead: string;

    if (publicIdentity && !isProxy) {
      headline = publicIdentity;
      statusLabel = "Public registrant";
      statusTone = "success";
      lead = "Organization or registrant identity published in the public record.";
    } else if (isProxy) {
      headline = "Privacy proxy";
      statusLabel = "Proxy service";
      statusTone = "neutral";
      lead = `Public record lists privacy service (${publicIdentity}) instead of the underlying owner.`;
    } else if (
      result.redactionDeclared ||
      result.redactions.length > 0 ||
      orgRedacted ||
      nameRedacted
    ) {
      headline = "Privacy protected";
      statusLabel = "RDAP Redacted";
      statusTone = "success";
      lead = "Personal registrant details are redacted under GDPR / RDAP privacy rules.";
    } else if (registrarFailed) {
      headline = "Registrar unavailable";
      statusLabel = "Partial record";
      statusTone = "warning";
      lead =
        "The registry record loaded, but the registrar's RDAP endpoint did not respond, so registrant details could not be read.";
    } else {
      headline = "Not published";
      statusLabel = "Withheld";
      statusTone = "neutral";
      lead = "This registry does not publish public registrant details.";
    }

    const region = [registrant?.stateProvince, registrant?.country].filter(Boolean).join(", ");
    const contactLink = safeExternalUrl(registrant?.contactUri ?? null);
    const contactEmail = registrant?.email ?? null;

    return {
      failure,
      registrant,
      cleanOrg,
      cleanName,
      orgRedacted,
      publicIdentity,
      isProxy,
      headline,
      statusLabel,
      statusTone,
      lead,
      region,
      contactLink,
      contactEmail,
    };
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

      <section aria-label="Registrant lookup results" className="mt-8">
        <StatusMessage className="mb-4" tone={requestError ? "danger" : "neutral"}>
          {loading
            ? `Checking public registrant details for ${name}…`
            : (requestError ??
              (result && derived
                ? result.status === "registered"
                  ? `${result.query.unicode}: ${derived.headline}.`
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
            description={`${result.query.unicode} has no current registration record, so it has no owner.`}
            kind="empty"
            title="Domain is not registered"
          />
        ) : null}

        {result && result.status === "registered" && derived ? (
          <div
            className={cx(
              "flex flex-col gap-6 border-t border-line pt-8 transition-opacity",
              loading && "opacity-50",
            )}
          >
            <div className="flex flex-wrap items-start justify-between gap-4">
              <PrimaryResult
                label="Registrant visibility"
                lead={derived.lead}
                tone={derived.publicIdentity && !derived.isProxy ? "accent" : "neutral"}
                value={derived.headline}
              />
              <div className="flex items-center gap-3">
                <StatusDot tone={derived.statusTone}>{derived.statusLabel}</StatusDot>
                <ActionButton
                  kind="share"
                  title={`Registrant visibility for ${result.query.unicode}`}
                  variant="ghost"
                />
              </div>
            </div>

            <DetailList
              inline
              items={[
                {
                  label: "Organization",
                  value: derived.cleanOrg ? (
                    derived.cleanOrg
                  ) : (
                    <span className="text-muted">
                      {derived.orgRedacted ? "Redacted" : "Not published"}
                    </span>
                  ),
                },
                ...(derived.cleanName && derived.cleanName !== derived.cleanOrg
                  ? [{ label: "Name", value: derived.cleanName }]
                  : []),
                {
                  label: "Location",
                  value: derived.region || <span className="text-muted">Not published</span>,
                },
                {
                  label: "Registrar",
                  value: result.registrar.name
                    ? `${result.registrar.name}${result.registrar.ianaId ? ` (IANA ${result.registrar.ianaId})` : ""}`
                    : "Not published",
                },
                {
                  label: "Contact form",
                  value: derived.contactLink ? (
                    <a
                      className="text-fg underline-offset-4 hover:text-accent hover:underline"
                      href={derived.contactLink.href}
                      rel="noopener noreferrer"
                      target="_blank"
                    >
                      {derived.contactLink.label} ↗
                    </a>
                  ) : derived.contactEmail ? (
                    <span className="break-all font-mono text-xs">{derived.contactEmail}</span>
                  ) : (
                    <span className="text-muted">Not published</span>
                  ),
                },
                {
                  label: "Abuse email",
                  value: result.registrar.abuseEmail ? (
                    <span className="inline-flex flex-wrap items-center justify-end gap-2">
                      <span className="break-all font-mono text-xs">
                        {result.registrar.abuseEmail}
                      </span>
                      <ActionButton
                        kind="copy"
                        label="Copy"
                        text={result.registrar.abuseEmail}
                        variant="ghost"
                      />
                    </span>
                  ) : (
                    <span className="text-muted">Not published</span>
                  ),
                },
                {
                  label: "Source",
                  value: coverageLabel(result),
                },
              ]}
            />

            {result.notes.length ? (
              <div className="flex flex-col gap-1">
                {result.notes.map((note, index) => (
                  <p className="text-xs text-muted" key={index}>
                    {note}
                  </p>
                ))}
              </div>
            ) : null}

            {result.redactions.length ? (
              <Disclosure title={`Redacted fields (${result.redactions.length})`}>
                <DetailList
                  inline
                  items={result.redactions.map((item) => ({
                    label: item.field,
                    value: <span className="text-xs text-muted">{item.explanation}</span>,
                  }))}
                />
              </Disclosure>
            ) : null}

            <div className="flex flex-wrap gap-4 text-xs">
              <Link
                className="text-muted underline-offset-4 hover:text-fg hover:underline"
                href={`/domain-registrar?name=${encodeURIComponent(result.query.unicode)}`}
              >
                Registrar &amp; abuse contacts →
              </Link>
              <Link
                className="text-muted underline-offset-4 hover:text-fg hover:underline"
                href={`/domain-lookup?name=${encodeURIComponent(result.query.unicode)}`}
              >
                Full WHOIS / RDAP record →
              </Link>
            </div>
          </div>
        ) : null}
      </section>
    </div>
  );
}
