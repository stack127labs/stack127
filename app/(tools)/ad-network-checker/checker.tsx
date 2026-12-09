"use client";

import {
  type FormEvent,
  type MouseEvent,
  type ReactNode,
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { ToolLayout } from "@/components/ui/page-parts";
import { StatusMessage } from "@/components/ui/status-message";
import { cx } from "@/components/ui/styles";
import { TextField } from "@/components/ui/text-field";
import { normalizeSite, SITE_PARAM, siteFromSearch } from "@/lib/ad-networks/checker";
import type { AdNetworkCheckerSiteView, AdNetworkSiteResponse } from "@/lib/ad-networks/types";
import {
  CheckerSections,
  ErrorResult,
  FoundResult,
  type Logos,
  MissingResult,
} from "./checker-result";

type Outcome =
  | { kind: "found"; domain: string; view: AdNetworkCheckerSiteView }
  | { kind: "missing"; domain: string }
  | { kind: "error"; domain: string; message: string };

/** How a check changes the address bar: a new entry, the same entry, or not at all. */
type History = "push" | "replace" | "none";

class FieldError extends Error {}

async function fetchSite(domain: string, signal: AbortSignal): Promise<AdNetworkSiteResponse> {
  const response = await fetch(`/api/ad-networks/site?domain=${encodeURIComponent(domain)}`, {
    signal,
  });
  const data = await response.json().catch(() => null);
  // The route's 400 messages are fixed text, never the input, so they can be shown as they are.
  if (response.status === 400)
    throw new FieldError(
      typeof data?.error === "string" ? data.error : "Enter a domain such as example.com.",
    );
  if (!response.ok || !data || typeof data.found !== "boolean")
    throw new Error("The check didn't finish. Try again in a moment.");
  return data as AdNetworkSiteResponse;
}

function writeAddress(domain: string | null, history: History) {
  if (history === "none") return;
  const url = new URL(window.location.href);
  url.searchParams.delete("domain");
  if (domain) url.searchParams.set(SITE_PARAM, domain);
  else url.searchParams.delete(SITE_PARAM);
  const next = `${url.pathname}${url.search}${url.hash}`;
  if (next === `${window.location.pathname}${window.location.search}${window.location.hash}`)
    return;
  if (history === "push") window.history.pushState(null, "", next);
  else window.history.replaceState(null, "", next);
}

/**
 * The ad network checker: a domain in, the networks we've confirmed on it out. The page is
 * static; the address's `?site=` (or stack127's `?domain=`) is read after load, every check
 * writes `?site=` back so the link can be shared, and Back and Forward show earlier checks.
 */
export function AdNetworkChecker({ logos, example }: { logos: Logos; example: string }) {
  const [value, setValue] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  const [pending, setPending] = useState<string | null>(null);
  const inputId = useId();
  const titleRef = useRef<HTMLHeadingElement>(null);
  const request = useRef<AbortController | null>(null);
  const focusTitle = useRef(false);

  const focusInput = useCallback(
    () => requestAnimationFrame(() => document.getElementById(inputId)?.focus()),
    [inputId],
  );

  const check = useCallback(
    async (raw: string, history: History, focus = true) => {
      const input = normalizeSite(raw);
      if (!input.ok) {
        request.current?.abort();
        setPending(null);
        setError(input.message);
        focusInput();
        return;
      }
      request.current?.abort();
      const controller = new AbortController();
      request.current = controller;
      setError(null);
      setValue(input.domain);
      setPending(input.domain);
      try {
        const data = await fetchSite(input.domain, controller.signal);
        writeAddress(data.domain, history);
        setOutcome(
          data.found && data.site
            ? { kind: "found", domain: data.domain, view: data.site }
            : { kind: "missing", domain: data.domain },
        );
        focusTitle.current = focus;
      } catch (caught) {
        if (controller.signal.aborted) return;
        if (caught instanceof FieldError) {
          setError(caught.message);
          focusInput();
        } else {
          writeAddress(input.domain, history);
          setOutcome({
            kind: "error",
            domain: input.domain,
            message: caught instanceof Error ? caught.message : "The check didn't finish.",
          });
          focusTitle.current = focus;
        }
      } finally {
        if (request.current === controller) {
          request.current = null;
          setPending(null);
        }
      }
    },
    [focusInput],
  );

  // A shared link checks its site right away, and Back and Forward show that entry's site.
  useEffect(() => {
    const read = (history: History) => {
      const site = siteFromSearch(window.location.search);
      if (site) {
        setValue(site);
        void check(site, history, false);
      } else {
        request.current?.abort();
        setValue("");
        setError(null);
        setOutcome(null);
        setPending(null);
      }
    };
    // `replace` turns stack127's `?domain=` into `?site=` without a new history entry.
    read("replace");
    const onPop = () => read("none");
    window.addEventListener("popstate", onPop);
    return () => {
      window.removeEventListener("popstate", onPop);
      request.current?.abort();
    };
  }, [check]);

  // After a check the visitor asked for, move focus to the result's title.
  useEffect(() => {
    if (!focusTitle.current || pending) return;
    focusTitle.current = false;
    titleRef.current?.focus({ preventScroll: true });
    titleRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [outcome, pending]);

  function submit(event: FormEvent) {
    event.preventDefault();
    void check(value, "push");
  }

  /** Checker links inside the result (similar sites) check here instead of reloading the page. */
  function onResultClick(event: MouseEvent<HTMLElement>) {
    const link = (event.target as HTMLElement).closest("a");
    if (
      !link ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey ||
      event.button !== 0
    )
      return;
    const url = new URL(link.href);
    if (url.origin !== window.location.origin || url.pathname !== window.location.pathname) return;
    const site = siteFromSearch(url.search);
    if (!site) return;
    event.preventDefault();
    setValue(site);
    window.scrollTo({ top: 0, behavior: "smooth" });
    void check(site, "push");
  }

  const busy = pending !== null;
  // While a new check runs, the last result stays, dimmed.
  const stale = busy && outcome !== null;

  const form = (
    <form className="flex flex-col gap-4" noValidate onSubmit={submit}>
      <TextField
        autoCapitalize="none"
        autoComplete="off"
        autoCorrect="off"
        error={error}
        hint="A domain or any page address on the site."
        id={inputId}
        inputMode="url"
        label="Website"
        maxLength={2048}
        name={SITE_PARAM}
        onChange={(event) => {
          setValue(event.target.value);
          if (error) setError(null);
        }}
        placeholder="example.com"
        spellCheck={false}
        value={value}
      />
      <div className="flex flex-wrap items-center gap-3">
        <Button aria-busy={busy || undefined} type="submit" variant="primary">
          Check site
        </Button>
        <StatusMessage>{busy ? `Checking ${pending}…` : null}</StatusMessage>
      </div>
      <p className="text-[0.8125rem] text-muted">
        We show the ad networks we&apos;ve confirmed on the site, mostly from its ads.txt file.
      </p>
    </form>
  );

  let result: ReactNode;
  if (outcome?.kind === "found")
    result = <FoundResult logos={logos} titleRef={titleRef} view={outcome.view} />;
  else if (outcome?.kind === "missing")
    result = <MissingResult domain={outcome.domain} titleRef={titleRef} />;
  else if (outcome?.kind === "error")
    result = (
      <ErrorResult
        domain={outcome.domain}
        message={outcome.message}
        onRetry={() => void check(outcome.domain, "none")}
        titleRef={titleRef}
      />
    );
  else if (busy) result = <EmptyState kind="loading" title={`Checking ${pending}…`} />;
  else
    result = (
      <EmptyState
        action={<Button onClick={() => void check(example, "push")}>Try {example}</Button>}
        description="Enter a website to see its ad networks here."
        title="No site checked yet"
      />
    );

  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: delegates clicks on the checker links inside.
    // biome-ignore lint/a11y/useKeyWithClickEvents: the links are focusable and Enter fires this click.
    <div onClick={onResultClick}>
      <ToolLayout
        className={cx("[&>section]:transition-opacity", stale && "[&>section]:opacity-55")}
        input={form}
        result={<div aria-busy={busy || undefined}>{result}</div>}
      />
      {outcome?.kind === "found" ? (
        <div className={cx("transition-opacity", stale && "opacity-55")}>
          <CheckerSections view={outcome.view} />
        </div>
      ) : null}
    </div>
  );
}
