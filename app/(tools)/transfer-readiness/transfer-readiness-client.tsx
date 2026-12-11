"use client";

import Link from "next/link";
import { type FormEvent, useEffect, useMemo, useRef, useState } from "react";
import { ActionButton } from "@/components/ui/action-button";
import { Button } from "@/components/ui/button";
import { DataTable } from "@/components/ui/data-table";
import { Disclosure } from "@/components/ui/disclosure";
import { EmptyState } from "@/components/ui/empty-state";
import { type BadgeTone, DetailList, PrimaryResult, StatusDot } from "@/components/ui/results";
import { StatusMessage } from "@/components/ui/status-message";
import { cx } from "@/components/ui/styles";
import { TextField } from "@/components/ui/text-field";
import type {
  FindingState,
  TransferFinding,
  TransferReadiness,
} from "@/lib/domain/transfer-readiness";
import {
  cleanDomainInput,
  coverageLabel,
  DomainApiError,
  fetchFailureNotice,
  formatAgeHeadline,
  postDomainApi,
  syncDomainUrlQuery,
} from "@/lib/domain/ui-helpers";

const numberFmt = new Intl.NumberFormat("en-US");

const STATE_ORDER: Record<FindingState, number> = {
  blocked: 0,
  risk: 1,
  unknown: 2,
  clear: 3,
};

function findingBadge(state: FindingState): { label: string; tone: BadgeTone; muted?: boolean } {
  switch (state) {
    case "blocked":
      return { label: "Blocked", tone: "danger" };
    case "risk":
      return { label: "Review", tone: "warning" };
    case "clear":
      return { label: "Pass", tone: "success" };
    default:
      return { label: "Unknown", tone: "neutral", muted: true };
  }
}

export function TransferReadinessClient() {
  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [requestError, setRequestError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<TransferReadiness | null>(null);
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
      const data = await postDomainApi<TransferReadiness>(
        "/api/domain/transfer-readiness",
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
          : "Couldn't complete the transfer readiness check right now.",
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
    const reg = result.registration;
    const failure = fetchFailureNotice(reg.status, reg.query.unicode, reg.query.tld);
    const sorted = [...result.findings].sort((a, b) => STATE_ORDER[a.state] - STATE_ORDER[b.state]);
    const blockedCount = sorted.filter((f) => f.state === "blocked").length;
    const riskCount = sorted.filter((f) => f.state === "risk").length;
    const clearCount = sorted.filter((f) => f.state === "clear").length;
    const age = reg.registrationDate ? formatAgeHeadline(reg.registrationDate) : null;

    let headline: string;
    let tone: BadgeTone;
    if (blockedCount > 0) {
      headline = `${blockedCount} ${blockedCount === 1 ? "blocker" : "blockers"}`;
      tone = "warning";
    } else if (riskCount > 0) {
      headline = `${riskCount} ${riskCount === 1 ? "review item" : "review items"}`;
      tone = "accent";
    } else {
      headline = "Clear publicly";
      tone = "success";
    }

    return { reg, failure, sorted, blockedCount, riskCount, clearCount, age, headline, tone };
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

      <section aria-label="Transfer readiness results" className="mt-8">
        <StatusMessage className="mb-4" tone={requestError ? "danger" : "neutral"}>
          {loading
            ? `Checking public transfer locks and policy rules for ${name}…`
            : (requestError ??
              (result && derived
                ? derived.failure
                  ? derived.failure.title
                  : derived.reg.status === "registered"
                    ? result.summary
                    : `${derived.reg.query.unicode}: not registered.`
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

        {result && derived && derived.reg.status === "not_registered" ? (
          <EmptyState
            action={
              <Link
                className="text-sm text-accent underline-offset-4 hover:underline"
                href={`/domain-availability?name=${encodeURIComponent(derived.reg.query.unicode)}`}
              >
                Check availability &amp; sibling TLDs →
              </Link>
            }
            description={`${derived.reg.query.unicode} is not registered, so there is nothing to transfer.`}
            kind="empty"
            title="Domain is not registered"
          />
        ) : null}

        {result && derived && derived.reg.status === "registered" ? (
          <div
            className={cx(
              "grid gap-10 border-t border-line pt-8 transition-opacity @3xl:grid-cols-[18rem_minmax(0,1fr)] @3xl:gap-12",
              loading && "opacity-50",
            )}
          >
            <div className="flex min-w-0 flex-col gap-5">
              <div className="flex items-center justify-between gap-2">
                <span className="truncate font-mono text-sm font-semibold text-fg">
                  {derived.reg.query.unicode}
                </span>
                <ActionButton
                  kind="share"
                  title={`Transfer readiness for ${derived.reg.query.unicode}`}
                  variant="ghost"
                />
              </div>

              <PrimaryResult
                label="Transfer status"
                lead={result.summary}
                tone={derived.tone}
                value={derived.headline}
              />

              <DetailList
                inline
                items={[
                  {
                    label: "Current registrar",
                    value: derived.reg.registrar.name ?? "Not published",
                  },
                  {
                    label: "Checks clear",
                    value: (
                      <span className="font-mono">
                        {derived.clearCount} / {derived.sorted.length}
                      </span>
                    ),
                  },
                  {
                    label: "Review warnings",
                    value: <span className="font-mono">{derived.riskCount}</span>,
                  },
                  {
                    label: "Domain age",
                    value: (
                      <span className="font-mono">
                        {derived.age
                          ? `${numberFmt.format(derived.age.totalDays)} days`
                          : "Not published"}
                      </span>
                    ),
                  },
                  {
                    label: "Policy",
                    value:
                      result.policyApplies === false
                        ? `.${derived.reg.query.tld} registry rules`
                        : `${result.policy.afterRegistrationDays}-day ICANN lock`,
                  },
                  {
                    label: "Source",
                    value: coverageLabel(derived.reg),
                  },
                ]}
              />

              <div className="flex flex-wrap gap-4 text-xs">
                <Link
                  className="text-muted underline-offset-4 hover:text-fg hover:underline"
                  href={`/domain-registrar?name=${encodeURIComponent(derived.reg.query.unicode)}`}
                >
                  Registrar details →
                </Link>
                {derived.reg.dnssecSigned ? (
                  <Link
                    className="text-muted underline-offset-4 hover:text-fg hover:underline"
                    href={`/dnssec-checker?name=${encodeURIComponent(derived.reg.query.unicode)}`}
                  >
                    Inspect DNSSEC →
                  </Link>
                ) : null}
              </div>
            </div>

            <div className="flex min-w-0 flex-col gap-5">
              <DataTable
                columns={[
                  {
                    key: "title",
                    label: "Check",
                    render: (row: TransferFinding) => (
                      <span className="text-sm font-medium text-fg">{row.title}</span>
                    ),
                    value: (row: TransferFinding) => row.title,
                  },
                  {
                    key: "state",
                    label: "Status",
                    render: (row: TransferFinding) => {
                      const badge = findingBadge(row.state);
                      return (
                        <StatusDot
                          className="whitespace-nowrap"
                          muted={badge.muted}
                          tone={badge.tone}
                        >
                          {badge.label}
                        </StatusDot>
                      );
                    },
                    value: (row: TransferFinding) => STATE_ORDER[row.state],
                  },
                  {
                    key: "detail",
                    label: "Detail",
                    render: (row: TransferFinding) => (
                      <div className="min-w-0">
                        <span className="block text-xs leading-relaxed text-muted">
                          {row.detail}
                        </span>
                        {row.evidence ? (
                          <span className="mt-0.5 block break-all font-mono text-[0.75rem] text-faint">
                            {row.evidence}
                          </span>
                        ) : null}
                      </div>
                    ),
                    value: (row: TransferFinding) => row.detail,
                  },
                ]}
                label={`Transfer readiness checklist for ${derived.reg.query.unicode}`}
                rowKey="id"
                rows={derived.sorted}
              />

              <Disclosure title="What only your registrar account can verify">
                <ul className="flex flex-col gap-2 text-xs leading-relaxed text-muted">
                  {result.cannotCheck.map((item) => (
                    <li key={item}>• {item}</li>
                  ))}
                </ul>
              </Disclosure>
            </div>
          </div>
        ) : null}
      </section>
    </div>
  );
}
