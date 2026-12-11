"use client";

import Link from "next/link";
import { type FormEvent, useEffect, useMemo, useRef, useState } from "react";
import { ActionButton } from "@/components/ui/action-button";
import { BarList, type BarListRow } from "@/components/ui/bars";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { DetailList, PrimaryResult, Stats } from "@/components/ui/results";
import { StatusMessage } from "@/components/ui/status-message";
import { cx } from "@/components/ui/styles";
import { TextField } from "@/components/ui/text-field";
import { StepTimeline, type StepTimelineItem } from "@/components/ui/timeline";
import { humanDuration } from "@/lib/domain/duration";
import type { DomainRegistration } from "@/lib/domain/types";
import {
  cleanDomainInput,
  coverageLabel,
  DomainApiError,
  fetchFailureNotice,
  formatAgeHeadline,
  formatIsoDate,
  formatShortDate,
  postDomainApi,
  syncDomainUrlQuery,
} from "@/lib/domain/ui-helpers";

const numberFmt = new Intl.NumberFormat("en-US");

export function DomainAgeClient() {
  const [name, setName] = useState("");
  const [compare, setCompare] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [compareError, setCompareError] = useState<string | null>(null);
  const [requestError, setRequestError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<DomainRegistration | null>(null);
  const [compareResult, setCompareResult] = useState<DomainRegistration | null>(null);
  const [compareNotice, setCompareNotice] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  async function runCheck(rawName: string, rawCompare: string) {
    let cleanedName: string;
    try {
      cleanedName = cleanDomainInput(rawName);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Enter a valid domain name.");
      return;
    }

    let cleanedCompare: string | null = null;
    if (rawCompare.trim()) {
      try {
        cleanedCompare = cleanDomainInput(rawCompare);
      } catch (caught) {
        setCompareError(
          caught instanceof Error ? caught.message : "Enter a valid domain to compare.",
        );
        return;
      }
    }

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setError(null);
    setCompareError(null);
    setRequestError(null);
    setCompareNotice(null);
    setLoading(true);
    syncDomainUrlQuery({ name: cleanedName, compare: cleanedCompare });

    try {
      const [primaryRes, compareRes] = await Promise.allSettled([
        postDomainApi<DomainRegistration>(
          "/api/domain/lookup",
          { name: cleanedName, includeRegistrar: false },
          controller.signal,
        ),
        cleanedCompare
          ? postDomainApi<DomainRegistration>(
              "/api/domain/lookup",
              { name: cleanedCompare, includeRegistrar: false },
              controller.signal,
            )
          : Promise.resolve(null),
      ]);

      if (controller.signal.aborted) return;

      if (primaryRes.status === "rejected") {
        const caught = primaryRes.reason;
        setResult(null);
        setCompareResult(null);
        setRequestError(
          caught instanceof DomainApiError
            ? caught.message
            : "Couldn't complete the domain age check right now.",
        );
        return;
      }

      setResult(primaryRes.value);
      if (compareRes.status === "fulfilled") {
        setCompareResult(compareRes.value);
      } else {
        setCompareResult(null);
        setCompareNotice(
          compareRes.reason instanceof DomainApiError
            ? `Couldn't compare ${cleanedCompare}: ${compareRes.reason.message}`
            : `Couldn't fetch age for ${cleanedCompare}.`,
        );
      }
    } finally {
      if (!controller.signal.aborted) setLoading(false);
    }
  }
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const initialName = params.get("name")?.trim();
    const initialCompare = params.get("compare")?.trim() ?? "";
    if (initialName) {
      setName(initialName);
      setCompare(initialCompare);
      void runCheck(initialName, initialCompare);
    }
    return () => abortRef.current?.abort();
  }, []);

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    void runCheck(name, compare);
  }

  const derived = useMemo(() => {
    if (!result) return null;
    const failure = fetchFailureNotice(result.status, result.query.unicode, result.query.tld);
    const now = new Date();
    const age = result.registrationDate ? formatAgeHeadline(result.registrationDate, now) : null;

    const expiryDays = result.registryExpiryDate
      ? Math.ceil((new Date(result.registryExpiryDate).getTime() - now.getTime()) / 86_400_000)
      : null;

    const steps: StepTimelineItem[] = [];
    if (result.registrationDate) {
      steps.push({
        id: "registered",
        title: "Registered",
        detail: `Initial registration recorded in ${coverageLabel(result)}`,
        meta: formatIsoDate(result.registrationDate),
        tone: "success",
      });
    } else {
      steps.push({
        id: "registered-unknown",
        title: "Registration date",
        detail: "Not published by this registry",
        meta: "—",
        tone: "neutral",
      });
    }
    if (result.lastChangedDate) {
      steps.push({
        id: "updated",
        title: "Last registry update",
        meta: formatIsoDate(result.lastChangedDate),
        tone: "neutral",
      });
    }
    if (result.registryExpiryDate) {
      const remainingLabel =
        expiryDays === null
          ? ""
          : expiryDays < 0
            ? ` · expired ${humanDuration(Math.abs(expiryDays))} ago`
            : ` · ${humanDuration(expiryDays)} left`;
      steps.push({
        id: "renewal",
        title: "Next renewal",
        meta: (
          <span
            className={
              expiryDays !== null && expiryDays <= 30 ? "text-warning" : "text-accent-text"
            }
          >
            {formatIsoDate(result.registryExpiryDate)}
            {remainingLabel}
          </span>
        ),
        tone: expiryDays !== null && expiryDays <= 30 ? "warning" : "accent",
      });
    }

    let compareBlock: { rows: BarListRow[]; diffText: string } | null = null;
    if (
      age &&
      compareResult &&
      compareResult.status === "registered" &&
      compareResult.registrationDate
    ) {
      const otherAge = formatAgeHeadline(compareResult.registrationDate, now);
      if (otherAge) {
        const diffDays = age.totalDays - otherAge.totalDays;
        const diffText =
          Math.abs(diffDays) < 1
            ? "Registered on the same day"
            : diffDays > 0
              ? `${result.query.unicode} is ${humanDuration(diffDays)} older`
              : `${compareResult.query.unicode} is ${humanDuration(Math.abs(diffDays))} older`;
        compareBlock = {
          rows: [
            {
              label: <span className="font-mono">{result.query.unicode}</span>,
              value: Math.max(1, age.totalDays),
              display: age.headline,
            },
            {
              label: <span className="font-mono">{compareResult.query.unicode}</span>,
              value: Math.max(1, otherAge.totalDays),
              display: otherAge.headline,
              muted: true,
            },
          ],
          diffText,
        };
      }
    }

    return { failure, age, steps, compareBlock };
  }, [result, compareResult]);

  return (
    <div className="flex flex-col">
      <form
        className="grid gap-3 @2xl:grid-cols-[minmax(0,2fr)_minmax(0,1.25fr)_auto] @2xl:items-start"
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
          placeholder="stripe.com"
          spellCheck={false}
          value={name}
        />
        <TextField
          autoCapitalize="none"
          autoComplete="off"
          error={compareError}
          inputMode="url"
          label={
            <>
              Compare <span className="font-normal text-faint">optional</span>
            </>
          }
          name="compare"
          onChange={(event) => {
            setCompare(event.target.value);
            if (compareError) setCompareError(null);
          }}
          placeholder="example.com"
          spellCheck={false}
          value={compare}
        />
        <Button className="@2xl:mt-[1.625rem]" disabled={loading} type="submit" variant="primary">
          Check
        </Button>
      </form>

      <section aria-label="Domain age results" className="mt-8">
        <StatusMessage className="mb-4" tone={requestError ? "danger" : "neutral"}>
          {loading
            ? `Checking registration age for ${name}…`
            : (requestError ??
              (result && derived?.age
                ? `${result.query.unicode}: ${derived.age.headline} (${numberFmt.format(derived.age.totalDays)} days).`
                : result
                  ? `${result.query.unicode}: ${result.status.replace("_", " ")}.`
                  : ""))}
        </StatusMessage>

        {requestError && !result ? (
          <EmptyState
            action={
              <Button onClick={() => void runCheck(name, compare)} variant="secondary">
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
            description={`${result.query.unicode} is not currently registered, so it has no active domain age.`}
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
                  derived.age
                    ? `Registered on ${formatShortDate(result.registrationDate)} via ${coverageLabel(result)}.`
                    : `This registry (${coverageLabel(result)}) does not publish a creation date.`
                }
                tone={derived.age ? "accent" : "neutral"}
                unit={derived.age ? `${numberFmt.format(derived.age.totalDays)} days` : undefined}
                value={derived.age ? derived.age.headline : "Not published"}
              />
              <ActionButton
                kind="share"
                title={`Domain age for ${result.query.unicode}`}
                variant="ghost"
              />
            </div>

            <Stats
              items={[
                {
                  label: "Registered",
                  value: (
                    <span className="font-mono text-base">
                      {formatShortDate(result.registrationDate)}
                    </span>
                  ),
                },
                {
                  label: "Updated",
                  value: (
                    <span className="font-mono text-base">
                      {formatShortDate(result.lastChangedDate)}
                    </span>
                  ),
                },
                {
                  label: "Expires",
                  value: (
                    <span className="font-mono text-base">
                      {formatShortDate(result.registryExpiryDate)}
                    </span>
                  ),
                },
                {
                  label: "Registrar",
                  value: (
                    <span className="block truncate text-base">
                      {result.registrar.name ?? "Not published"}
                    </span>
                  ),
                },
              ]}
            />

            <StepTimeline steps={derived.steps} />

            {derived.compareBlock ? (
              <div className="flex flex-col gap-4 border-t border-line pt-6">
                <h2 className="text-sm font-medium text-fg">Age comparison</h2>
                <BarList rows={derived.compareBlock.rows} />
                <DetailList
                  inline
                  items={[
                    { label: "Difference", value: derived.compareBlock.diffText },
                    {
                      label: `${compareResult?.query.unicode ?? "Compared"} created`,
                      value: (
                        <span className="font-mono">
                          {formatIsoDate(compareResult?.registrationDate)}
                        </span>
                      ),
                    },
                  ]}
                />
              </div>
            ) : compareNotice ? (
              <p className="text-xs text-muted">{compareNotice}</p>
            ) : compareResult && compareResult.status === "not_registered" ? (
              <p className="text-xs text-muted">
                {compareResult.query.unicode} is not registered, so ages cannot be compared.
              </p>
            ) : compareResult && compareResult.status !== "registered" ? (
              <p className="text-xs text-muted">
                {fetchFailureNotice(
                  compareResult.status,
                  compareResult.query.unicode,
                  compareResult.query.tld,
                )?.detail ?? `Couldn't read registration data for ${compareResult.query.unicode}.`}
              </p>
            ) : compareResult && !compareResult.registrationDate ? (
              <p className="text-xs text-muted">
                {compareResult.query.unicode} does not publish a public registration date, so ages
                cannot be compared.
              </p>
            ) : null}
          </div>
        ) : null}
      </section>
    </div>
  );
}
