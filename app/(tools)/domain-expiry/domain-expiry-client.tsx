"use client";

import Link from "next/link";
import { type FormEvent, useEffect, useMemo, useRef, useState } from "react";
import { ActionButton } from "@/components/ui/action-button";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { type BadgeTone, PrimaryResult, Stats, StatusDot } from "@/components/ui/results";
import { StatusMessage } from "@/components/ui/status-message";
import { cx } from "@/components/ui/styles";
import { TextField } from "@/components/ui/text-field";
import { StepTimeline, type StepTimelineItem } from "@/components/ui/timeline";
import type { DomainRegistration } from "@/lib/domain/types";
import {
  addUtcDays,
  buildRenewalIcs,
  cleanDomainInput,
  coverageLabel,
  DomainApiError,
  fetchFailureNotice,
  formatShortDate,
  postDomainApi,
  syncDomainUrlQuery,
} from "@/lib/domain/ui-helpers";

const numberFmt = new Intl.NumberFormat("en-US");

type ExpiryPhase = {
  id: "active" | "grace" | "redemption" | "pending_delete" | "unknown";
  label: string;
  tone: BadgeTone;
};

function detectPhase(result: DomainRegistration, daysLeft: number | null): ExpiryPhase {
  const statuses = new Set(result.statuses.map((s) => s.rdap));
  if (statuses.has("pending delete")) {
    return { id: "pending_delete", label: "Pending delete", tone: "danger" };
  }
  if (statuses.has("redemption period")) {
    return { id: "redemption", label: "Redemption", tone: "danger" };
  }
  if (statuses.has("auto renew period") || statuses.has("renew period")) {
    return { id: "grace", label: "Renewal grace", tone: "warning" };
  }
  if (daysLeft === null) return { id: "unknown", label: "Unknown", tone: "neutral" };
  if (daysLeft < -60) return { id: "pending_delete", label: "Past redemption", tone: "danger" };
  if (daysLeft < -30) return { id: "redemption", label: "Est. redemption", tone: "danger" };
  if (daysLeft < 0) return { id: "grace", label: "Expired / grace", tone: "warning" };
  if (daysLeft <= 30) return { id: "active", label: "Renew soon", tone: "warning" };
  return { id: "active", label: "Active", tone: "success" };
}

export function DomainExpiryClient() {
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
        { name: cleaned, includeRegistrar: false },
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
          : "Couldn't complete the expiry check right now.",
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
    const expiryIso = result.registryExpiryDate;
    const expiryDate = expiryIso ? new Date(expiryIso) : null;
    const validExpiry = expiryDate && !Number.isNaN(expiryDate.getTime()) ? expiryDate : null;
    const daysLeft = validExpiry
      ? Math.ceil((validExpiry.getTime() - Date.now()) / 86_400_000)
      : null;

    const phase = detectPhase(result, daysLeft);
    const deleteProtected = result.statuses.some(
      (s) => s.rdap === "client delete prohibited" || s.rdap === "server delete prohibited",
    );
    const isCcTld = result.query.tldType === "country-code";

    const steps: StepTimelineItem[] = [];
    if (expiryIso && validExpiry) {
      steps.push(
        {
          id: "active",
          title: "Active registration",
          detail: isCcTld
            ? "Governed by registry policy"
            : "Normal resolution and standard renewal pricing",
          meta: `Through ${formatShortDate(expiryIso)}`,
          tone:
            phase.id === "active"
              ? daysLeft !== null && daysLeft <= 30
                ? "warning"
                : "success"
              : "neutral",
        },
        {
          id: "grace",
          title: "Renewal grace (~30 days)",
          detail: "Typical registrar auto-renew grace window before redemption fees apply",
          meta: `${addUtcDays(expiryIso, 1)} – ${addUtcDays(expiryIso, 30)}`,
          tone: phase.id === "grace" ? "warning" : "neutral",
        },
        {
          id: "redemption",
          title: "Redemption period (30 days)",
          detail: "Domain is removed from DNS; recovery requires a registrar redemption fee",
          meta: `${addUtcDays(expiryIso, 31)} – ${addUtcDays(expiryIso, 60)}`,
          tone: phase.id === "redemption" ? "danger" : "neutral",
        },
        {
          id: "drop",
          title: "Pending delete (5 days) → Drop",
          detail: "Cannot be renewed or restored; released to the public pool after day 5",
          meta: `~${addUtcDays(expiryIso, 66)}`,
          tone: phase.id === "pending_delete" ? "danger" : "neutral",
        },
      );
    }

    const icsData =
      expiryIso && validExpiry
        ? buildRenewalIcs(result.query.domain, expiryIso, result.registrar.name)
        : "";

    return { failure, daysLeft, phase, deleteProtected, isCcTld, steps, icsData };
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
          Check
        </Button>
      </form>

      <section aria-label="Domain expiry results" className="mt-8">
        <StatusMessage className="mb-4" tone={requestError ? "danger" : "neutral"}>
          {loading
            ? `Checking registry expiry for ${name}…`
            : (requestError ??
              (result && derived
                ? result.status === "registered" && derived.daysLeft !== null
                  ? `${result.query.unicode}: ${derived.daysLeft < 0 ? `expired ${Math.abs(derived.daysLeft)} days ago` : `${derived.daysLeft} days left`}.`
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
            description={`${result.query.unicode} has no current registration record, so there is no active expiration date.`}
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
                label={<span className="font-mono">{result.query.unicode}</span>}
                lead={
                  result.registryExpiryDate
                    ? `Registry expiration from ${coverageLabel(result)}.`
                    : `This registry (${coverageLabel(result)}) does not publish an expiration date publicly.`
                }
                tone={
                  derived.daysLeft === null
                    ? "neutral"
                    : derived.daysLeft < 0
                      ? "danger"
                      : derived.daysLeft <= 30
                        ? "warning"
                        : "accent"
                }
                unit={
                  derived.daysLeft === null
                    ? undefined
                    : derived.daysLeft < 0
                      ? "past expiry"
                      : "left"
                }
                value={
                  derived.daysLeft === null
                    ? "Not published"
                    : `${numberFmt.format(Math.abs(derived.daysLeft))} ${Math.abs(derived.daysLeft) === 1 ? "day" : "days"}`
                }
              />
              <div className="flex flex-wrap items-center gap-2">
                {derived.icsData ? (
                  <ActionButton
                    data={derived.icsData}
                    filename={`renew-${result.query.domain}.ics`}
                    kind="download"
                    label="Download .ics"
                    type="text/calendar;charset=utf-8"
                    variant="secondary"
                  />
                ) : null}
                <ActionButton
                  kind="share"
                  title={`Expiry timeline for ${result.query.unicode}`}
                  variant="ghost"
                />
              </div>
            </div>

            <Stats
              items={[
                {
                  label: "Expires",
                  value: (
                    <span className="font-mono text-base">
                      {formatShortDate(result.registryExpiryDate)}
                    </span>
                  ),
                },
                {
                  label: "Phase",
                  value: <StatusDot tone={derived.phase.tone}>{derived.phase.label}</StatusDot>,
                },
                {
                  label: "Registrar",
                  value: (
                    <span className="block truncate text-base">
                      {result.registrar.name ?? "Not published"}
                    </span>
                  ),
                },
                {
                  label: "Delete lock",
                  value: (
                    <StatusDot
                      muted={!derived.deleteProtected}
                      tone={derived.deleteProtected ? "success" : "neutral"}
                    >
                      {derived.deleteProtected ? "Protected" : "Off"}
                    </StatusDot>
                  ),
                },
              ]}
            />

            {derived.steps.length ? (
              <div className="flex flex-col gap-3">
                <StepTimeline steps={derived.steps} />
                {derived.isCcTld ? (
                  <p className="text-xs text-muted">
                    Note: .{result.query.tld} is a country-code TLD; post-expiry grace and
                    redemption windows are set by its national registry and may differ from ICANN
                    gTLD timings.
                  </p>
                ) : null}
              </div>
            ) : null}
          </div>
        ) : null}
      </section>
    </div>
  );
}
