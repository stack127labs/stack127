"use client";

import Link from "next/link";
import { type FormEvent, useEffect, useMemo, useRef, useState } from "react";
import { ActionButton } from "@/components/ui/action-button";
import { Button } from "@/components/ui/button";
import { ChoiceGroup, Switch } from "@/components/ui/choices";
import { DataTable } from "@/components/ui/data-table";
import { EmptyState } from "@/components/ui/empty-state";
import { Stats, StatusDot } from "@/components/ui/results";
import { StatusMessage } from "@/components/ui/status-message";
import { cx } from "@/components/ui/styles";
import { TextField } from "@/components/ui/text-field";
import { MAX_TLDS, type MultiTldResult, type MultiTldRow } from "@/lib/domain/multi-tld-shared";
import { DomainApiError, postDomainApi, syncDomainUrlQuery } from "@/lib/domain/ui-helpers";

const TLD_BUNDLES = [
  { id: "core", label: "Core (.com .net .org .co)", tlds: ["com", "net", "org", "co"] },
  { id: "tech", label: "Tech (.dev .app .ai .io)", tlds: ["dev", "app", "ai", "io"] },
  { id: "country", label: "Country (.uk .de .ca .fr)", tlds: ["uk", "de", "ca", "fr"] },
] as const;

type BundleId = (typeof TLD_BUNDLES)[number]["id"];

function parseExtraTlds(raw: string): string[] {
  return raw
    .split(/[\s,;]+/)
    .map((item) => item.trim().toLowerCase().replace(/^\./, ""))
    .filter((item) => /^[a-z0-9-]{2,63}$/.test(item));
}

function resolveTldList(selectedBundles: string[], extraRaw: string): string[] {
  const fromBundles = TLD_BUNDLES.filter((b) => selectedBundles.includes(b.id)).flatMap(
    (b) => b.tlds,
  );
  const extras = parseExtraTlds(extraRaw);
  return [...new Set([...fromBundles, ...extras])].slice(0, MAX_TLDS);
}

type TableRow = MultiTldRow & {
  id: string;
  displayDomain: string;
  stateRank: number;
};

export function MultiTldClient() {
  const [name, setName] = useState("");
  const [bundles, setBundles] = useState<string[]>(["core", "tech"]);
  const [extraTlds, setExtraTlds] = useState("");
  const [availableOnly, setAvailableOnly] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [requestError, setRequestError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<MultiTldResult | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const selectedTlds = useMemo(() => resolveTldList(bundles, extraTlds), [bundles, extraTlds]);

  async function runCheck(rawName: string, tldsToCheck: string[]) {
    const trimmed = rawName.trim().replace(/\.$/, "");
    if (!trimmed) {
      setError("Enter a bare name to check, like stackpulse.");
      return;
    }
    if (trimmed.includes(".")) {
      setError("Enter the name only, without an ending. Pick the extensions below.");
      return;
    }
    if (/\s/.test(trimmed)) {
      setError("Domain names cannot contain spaces.");
      return;
    }
    if (!tldsToCheck.length) {
      setError("Pick at least one TLD bundle or enter an extension.");
      return;
    }

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setError(null);
    setRequestError(null);
    setLoading(true);
    syncDomainUrlQuery({
      name: trimmed,
      tlds: tldsToCheck.join(","),
    });

    try {
      const data = await postDomainApi<MultiTldResult>(
        "/api/domain/multi-tld",
        { name: trimmed, tlds: tldsToCheck },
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
          : "Couldn't complete the multi-TLD check right now.",
      );
    } finally {
      if (!controller.signal.aborted) setLoading(false);
    }
  }
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const initialName = params.get("name")?.trim();
    const initialTldsParam = params.get("tlds")?.trim();
    const initialTlds = initialTldsParam
      ? parseExtraTlds(initialTldsParam).slice(0, MAX_TLDS)
      : resolveTldList(["core", "tech"], "");
    if (initialName) {
      setName(initialName);
      if (initialTldsParam && initialTlds.length) {
        const matchedBundles: BundleId[] = [];
        for (const bundle of TLD_BUNDLES) {
          if (bundle.tlds.every((t) => initialTlds.includes(t))) matchedBundles.push(bundle.id);
        }
        const covered = new Set<string>(
          TLD_BUNDLES.filter((b) => matchedBundles.includes(b.id)).flatMap((b) => b.tlds),
        );
        const leftover = initialTlds.filter((t) => !covered.has(t));
        setBundles(matchedBundles);
        setExtraTlds(leftover.map((t) => `.${t}`).join(", "));
      }
      void runCheck(
        initialName,
        initialTlds.length ? initialTlds : resolveTldList(["core", "tech"], ""),
      );
    }
    return () => abortRef.current?.abort();
  }, []);

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    void runCheck(name, selectedTlds);
  }

  const derived = useMemo(() => {
    if (!result) return null;
    const allRows: TableRow[] = result.rows
      .map((row) => ({
        ...row,
        id: row.domain,
        displayDomain:
          result.unicode && result.unicode !== result.name
            ? `${result.unicode}.${row.tld}`
            : row.domain,
        stateRank:
          row.state === "not_registered"
            ? 0
            : row.state === "registered"
              ? 1
              : row.state === "cannot_check"
                ? 2
                : 3,
      }))
      .sort((a, b) => a.stateRank - b.stateRank);

    const availableCount = allRows.filter((r) => r.state === "not_registered").length;
    const takenCount = allRows.filter((r) => r.state === "registered").length;
    const unknownCount = allRows.length - availableCount - takenCount;
    const visibleRows = availableOnly
      ? allRows.filter((r) => r.state === "not_registered")
      : allRows;

    return { allRows, visibleRows, availableCount, takenCount, unknownCount };
  }, [result, availableOnly]);

  return (
    <div className="grid gap-10 @3xl:grid-cols-[19rem_minmax(0,1fr)] @3xl:items-start">
      <form
        className="flex min-w-0 flex-col gap-5 border-b border-line pb-6 @3xl:border-r @3xl:border-b-0 @3xl:pr-8 @3xl:pb-0"
        noValidate
        onSubmit={onSubmit}
      >
        <TextField
          autoCapitalize="none"
          autoComplete="off"
          error={error}
          label="Name"
          name="name"
          onChange={(event) => {
            setName(event.target.value);
            if (error) setError(null);
          }}
          placeholder="stackpulse"
          spellCheck={false}
          value={name}
        />

        <ChoiceGroup
          choices={TLD_BUNDLES.map((b) => ({ value: b.id, label: b.label }))}
          label="TLD bundles"
          look="chips"
          multiple
          onChange={(next) => {
            setBundles(Array.isArray(next) ? next : [next]);
            if (error) setError(null);
          }}
          value={bundles}
        />

        <TextField
          autoCapitalize="none"
          autoComplete="off"
          hint={`Up to ${MAX_TLDS} extensions per check (${selectedTlds.length} selected).`}
          label={
            <>
              Extra TLDs <span className="font-normal text-faint">optional</span>
            </>
          }
          name="extra"
          onChange={(event) => setExtraTlds(event.target.value)}
          placeholder=".xyz, .me, .sh"
          spellCheck={false}
          value={extraTlds}
        />

        <Switch
          checked={availableOnly}
          label="Available only"
          onChange={(event) => setAvailableOnly(event.target.checked)}
        />

        <Button disabled={loading} type="submit" variant="primary">
          Check {selectedTlds.length ? `${selectedTlds.length} TLDs` : "TLDs"}
        </Button>
      </form>

      <section aria-label="Multi-TLD results" className="flex min-w-0 flex-col gap-5">
        <StatusMessage tone={requestError ? "danger" : "neutral"}>
          {loading
            ? `Checking ${name} across ${selectedTlds.length} extensions…`
            : (requestError ??
              (result && derived
                ? `${result.unicode}: ${derived.availableCount} of ${result.checkedCount} available.`
                : ""))}
        </StatusMessage>

        {requestError && !result ? (
          <EmptyState
            action={
              <Button onClick={() => void runCheck(name, selectedTlds)} variant="secondary">
                Try again
              </Button>
            }
            kind="error"
            title={requestError}
          />
        ) : null}

        {!result && !loading && !requestError ? (
          <EmptyState
            description="Enter a brand or project name on the left to check up to 12 extensions directly against live registries."
            kind="empty"
            title="Ready to scan extensions"
          />
        ) : null}

        {result && derived ? (
          <div className={cx("flex flex-col gap-5 transition-opacity", loading && "opacity-50")}>
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-sm font-semibold text-fg">{result.unicode}</span>
              <ActionButton
                kind="share"
                title={`Multi-TLD availability for ${result.unicode}`}
                variant="ghost"
              />
            </div>

            <Stats
              items={[
                { label: "Checked", value: String(result.checkedCount) },
                {
                  label: "Available",
                  value: <span className="text-success">{derived.availableCount}</span>,
                },
                { label: "Taken", value: String(derived.takenCount) },
                ...(derived.unknownCount > 0
                  ? [{ label: "Unverified", value: String(derived.unknownCount) }]
                  : []),
              ]}
              minWidth="7rem"
            />

            {derived.visibleRows.length ? (
              <DataTable
                columns={[
                  {
                    key: "domain",
                    label: "Domain",
                    sortable: true,
                    render: (row: TableRow) => (
                      <div className="min-w-0">
                        <span className="block font-mono text-[0.8125rem] font-medium text-fg">
                          {row.displayDomain}
                        </span>
                        {row.displayDomain !== row.domain ? (
                          <span className="block font-mono text-xs text-faint">{row.domain}</span>
                        ) : null}
                      </div>
                    ),
                    value: (row: TableRow) => row.displayDomain,
                  },
                  {
                    key: "status",
                    label: "Status",
                    sortable: true,
                    render: (row: TableRow) =>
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
                    value: (row: TableRow) => row.stateRank,
                  },
                  {
                    key: "signal",
                    label: "Signal",
                    sortable: true,
                    render: (row: TableRow) => (
                      <span className="text-xs text-muted">
                        {row.state === "registered" && row.registrar
                          ? row.registrar
                          : row.sourceHost
                            ? row.sourceHost
                            : row.detail}
                      </span>
                    ),
                    value: (row: TableRow) => row.registrar ?? row.sourceHost ?? row.detail,
                  },
                  {
                    key: "lookup",
                    label: "Lookup",
                    className: "text-right",
                    render: (row: TableRow) =>
                      row.state === "registered" ? (
                        <Link
                          className="whitespace-nowrap text-xs text-muted underline-offset-4 hover:text-fg hover:underline"
                          href={`/domain-lookup?name=${encodeURIComponent(row.displayDomain)}`}
                        >
                          WHOIS →
                        </Link>
                      ) : (
                        <span className="text-xs text-faint">—</span>
                      ),
                    value: (row: TableRow) => row.stateRank,
                  },
                ]}
                label={`TLD availability for ${result.unicode}`}
                rowKey="id"
                rows={derived.visibleRows}
              />
            ) : (
              <EmptyState
                description="None of the checked extensions were available. Turn off 'Available only' to see taken rows."
                kind="empty"
                title="No available extensions in this batch"
              />
            )}
          </div>
        ) : null}
      </section>
    </div>
  );
}
