"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  type FormEvent,
  Fragment,
  type RefObject,
  Suspense,
  useEffect,
  useRef,
  useState,
} from "react";
import { AhrefsCredit } from "@/components/ad-networks/ahrefs-credit";
import { NetworkLogo } from "@/components/ad-networks/network-card";
import { Button } from "@/components/ui/button";
import { Stats } from "@/components/ui/results";
import { cx } from "@/components/ui/styles";
import { TextField } from "@/components/ui/text-field";
import type { CheckerNetwork, CheckerSite } from "@/lib/ad-networks/checker";
import { formatDay, trafficText } from "@/lib/ad-networks/site-format";

type Logos = Record<string, string | null>;

/** What the tool shows under the form. `focus` is true after the visitor's own submit: focus
 * then moves to the answer, or back to the field on an error. */
type View =
  | { kind: "idle" }
  | { kind: "found"; site: CheckerSite; focus: boolean }
  | { kind: "unknown"; domain: string; focus: boolean }
  | { kind: "invalid"; focus: boolean }
  | { kind: "failed"; focus: boolean };

/** A check to run: a new object each time, so checking the same site again runs again. */
type Request = { site: string; focus: boolean } | null;

/** What each network asks for to join, as shown on its page. Null when it publishes nothing. */
type JoinRules = Record<string, string | null>;

type Props = { logos: Logos; joinRules: JoinRules; nichePages: string[] };

// One site each for a managed network, a big premium network and a self-serve one.
const examples = ["bloxodes.com", "recipetineats.com", "armyrecognition.com"];

const messages = {
  invalid: "Enter a website like example.com.",
  failed: "Couldn't check right now. Try again.",
};

const monthFormat = new Intl.DateTimeFormat("en-US", {
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});
const month = (iso: string | null) => (iso ? monthFormat.format(new Date(iso)) : null);

const textLink =
  "underline decoration-line-strong underline-offset-3 hover:decoration-current focus-visible:outline-2 focus-visible:outline-accent-text";

/** A domain or URL as typed, into the bare host the API looks up. Null when it can't be one.
 * The API checks it fully; this only keeps a shared ?site= link short and canonical. */
function toDomain(text: string): string | null {
  const value = text.trim();
  if (!value || value.length > 2048) return null;
  try {
    const url = new URL(/^https?:\/\//i.test(value) ? value : `https://${value}`);
    if (url.username || url.password || url.port) return null;
    const host = url.hostname
      .toLowerCase()
      .replace(/\.$/, "")
      .replace(/^www\./, "");
    return host.includes(".") ? host : null;
  } catch {
    return null;
  }
}

async function lookUp(domain: string, focus: boolean, signal: AbortSignal): Promise<View> {
  try {
    const response = await fetch(`/api/ad-networks/site?domain=${encodeURIComponent(domain)}`, {
      signal,
    });
    if (response.status === 400) return { kind: "invalid", focus };
    if (!response.ok) return { kind: "failed", focus };
    const body = (await response.json()) as CheckerSite | { domain: string; found: false };
    return body.found
      ? { kind: "found", site: body, focus }
      : { kind: "unknown", domain: body.domain, focus };
  } catch {
    return { kind: "failed", focus };
  }
}

/**
 * The checker: a website field, and the answer for the site in the URL (`?site=`). The URL is
 * the state, so a shared link, reload, and back and forward all show the right site. A legacy
 * `?domain=` link is accepted and rewritten to `?site=`.
 */
export function Checker(props: Props) {
  return (
    // The static HTML has the form; the URL is read once the page runs in the browser.
    <Suspense fallback={<Tool {...props} site={null} />}>
      <FromUrl {...props} />
    </Suspense>
  );
}

function FromUrl(props: Props) {
  const params = useSearchParams();
  const site = params.get("site");
  const raw = params.get("domain");
  // Normalized once and used both for the check and the new URL, so rewriting the URL doesn't
  // change the site the tool is checking.
  const legacy = raw === null ? null : (toDomain(raw) ?? raw);
  useEffect(() => {
    if (site === null && legacy !== null)
      window.history.replaceState(null, "", `?site=${encodeURIComponent(legacy)}`);
  }, [site, legacy]);
  return <Tool {...props} site={site ?? legacy} />;
}

function Tool({ logos, joinRules, nichePages, site }: Props & { site: string | null }) {
  const [value, setValue] = useState(site ?? "");
  // A ?site= link starts checking on the first render, so it shows "Checking…", not the idle hint.
  const [request, setRequest] = useState<Request>(() =>
    site === null ? null : { site, focus: false },
  );
  const [view, setView] = useState<View>({ kind: "idle" });
  const [busy, setBusy] = useState(site !== null);
  const answer = useRef<HTMLHeadingElement>(null);
  const form = useRef<HTMLFormElement>(null);

  // The URL changed (first load, back or forward, or a submit): check that site, without moving
  // focus unless the visitor's own submit asked for it.
  useEffect(() => {
    setValue(site ?? "");
    setRequest((current) =>
      site === null ? null : current?.site === site ? current : { site, focus: false },
    );
  }, [site]);

  useEffect(() => {
    if (!request) {
      setView({ kind: "idle" });
      setBusy(false);
      return;
    }
    const domain = toDomain(request.site);
    if (!domain) {
      setView({ kind: "invalid", focus: request.focus });
      setBusy(false);
      return;
    }
    const controller = new AbortController();
    setBusy(true);
    lookUp(domain, request.focus, controller.signal).then((next) => {
      // A newer check replaced this one.
      if (controller.signal.aborted) return;
      setView(next);
      setBusy(false);
    });
    return () => controller.abort();
  }, [request]);

  useEffect(() => {
    if (view.kind === "idle" || !view.focus) return;
    if (view.kind === "found" || view.kind === "unknown") answer.current?.focus();
    else {
      const field = form.current?.elements.namedItem("site");
      if (field instanceof HTMLInputElement) field.focus();
    }
  }, [view]);

  function check(text: string) {
    const domain = toDomain(text);
    if (!domain) {
      // Through the request, so a check still loading is cancelled and can't replace this error.
      setRequest({ site: text, focus: true });
      return;
    }
    setValue(domain);
    setRequest({ site: domain, focus: true });
    if (domain !== site) window.history.pushState(null, "", `?site=${encodeURIComponent(domain)}`);
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    check(value);
  }

  const error =
    view.kind === "invalid" ? messages.invalid : view.kind === "failed" ? messages.failed : null;

  return (
    <div className="flex max-w-2xl flex-col gap-6">
      <form className="flex flex-wrap items-start gap-2" noValidate onSubmit={submit} ref={form}>
        <TextField
          autoCapitalize="none"
          autoComplete="off"
          className="min-w-0 flex-1 basis-56"
          enterKeyHint="go"
          error={error ? <span role="alert">{error}</span> : null}
          hideLabel
          inputMode="url"
          label="Website"
          name="site"
          onChange={(event) => setValue(event.target.value)}
          placeholder="example.com"
          spellCheck={false}
          value={value}
        />
        <Button aria-busy={busy || undefined} type="submit" variant="primary">
          Check
        </Button>
      </form>

      {view.kind === "idle" && !busy ? (
        <p className="text-sm text-muted">
          Try{" "}
          {examples.map((example, index) => (
            <Fragment key={example}>
              {index ? ", " : null}
              <button
                className={cx("cursor-pointer", textLink)}
                onClick={() => check(example)}
                type="button"
              >
                {example}
              </button>
            </Fragment>
          ))}
        </p>
      ) : null}

      {busy ? (
        <p className="text-sm text-muted" role="status">
          Checking…
        </p>
      ) : view.kind === "found" || view.kind === "unknown" ? (
        <section
          aria-label="Result"
          className="flex flex-col gap-5 rounded-lg border border-line bg-surface p-5 md:p-6"
        >
          {view.kind === "found" ? (
            <Found
              answer={answer}
              joinRules={joinRules}
              logos={logos}
              nichePages={nichePages}
              site={view.site}
            />
          ) : (
            <div className="flex flex-col gap-1">
              <h2
                className="text-xl font-normal text-pretty outline-none md:text-2xl [&_strong]:font-semibold"
                ref={answer}
                tabIndex={-1}
              >
                No record of <strong>{view.domain}</strong> yet.
              </h2>
              <p className="text-sm text-muted">That doesn't mean it runs no ads.</p>
            </div>
          )}
        </section>
      ) : null}
    </div>
  );
}

/** "Mediavine", "Mediavine and Ezoic", "A, B and C", "A, B, C and 2 more", each name a link. */
function NetworkNames({ networks }: { networks: CheckerNetwork[] }) {
  const shown = networks.slice(0, 3);
  const more = networks.length - shown.length;
  const parts = [
    ...shown.map((network) => (
      <Link
        className={cx("font-semibold text-fg", textLink)}
        href={`/ad-networks/${network.slug}`}
        key={network.slug}
        prefetch={false}
      >
        {network.name}
      </Link>
    )),
    ...(more ? [<Fragment key="more">{more} more</Fragment>] : []),
  ];
  return parts.map((part, index) => (
    <Fragment key={index}>
      {index === 0 ? null : index === parts.length - 1 ? " and " : ", "}
      {part}
    </Fragment>
  ));
}

function Found({
  site,
  logos,
  joinRules,
  nichePages,
  answer,
}: {
  site: CheckerSite;
  logos: Logos;
  joinRules: JoinRules;
  nichePages: string[];
  answer: RefObject<HTMLHeadingElement | null>;
}) {
  // Stale networks are still listed by the site. With at least one live network the answer says
  // "runs" for all of them; with only stale ones it says the site lists them.
  const current = site.networks.filter((network) => network.status !== "ended");
  const seen = current.some((network) => network.status === "live");
  const checked = formatDay(site.checked, true);
  const niche = site.niche;
  // The next step: the network running the site's ads, filtered to sites in the same niche.
  const lead =
    current.find((network) => network.manager && network.status === "live") ??
    current.find((network) => network.status === "live");
  return (
    <>
      <div className="flex flex-col gap-1">
        <h2
          className="text-xl font-normal text-pretty outline-none md:text-2xl [&_strong]:font-semibold"
          ref={answer}
          tabIndex={-1}
        >
          <strong>{site.domain}</strong>{" "}
          {!current.length ? (
            "no longer runs a network we track."
          ) : seen ? (
            <>
              runs <NetworkNames networks={current} />.
            </>
          ) : (
            <>
              lists <NetworkNames networks={current} />, but we haven't seen{" "}
              {current.length === 1 ? "it" : "them"} lately.
            </>
          )}
        </h2>
        {checked ? (
          <p className="text-sm text-muted">
            Checked <time dateTime={site.checked ?? undefined}>{checked}</time>
          </p>
        ) : null}
      </div>

      <ul aria-label="Networks" className="divide-y divide-line border-y border-line">
        {site.networks.map((network) => (
          <li className="flex items-center gap-3 py-2.5" key={network.slug}>
            <NetworkLogo name={network.name} size="sm" src={logos[network.slug] ?? null} />
            <div className="grid min-w-0 flex-1 gap-x-4 gap-y-0.5 sm:grid-cols-[minmax(0,1fr)_8rem_8rem] sm:items-center">
              <span className="min-w-0 [overflow-wrap:anywhere]">
                <Link
                  className={cx("font-medium", textLink)}
                  href={`/ad-networks/${network.slug}`}
                  prefetch={false}
                >
                  {network.name}
                </Link>
                {network.manager ? (
                  <span className="text-sm text-muted"> · Manages ads</span>
                ) : null}
                {network.status !== "ended" && joinRules[network.slug] ? (
                  <span className="block text-sm text-muted">
                    To join: {joinRules[network.slug]}
                  </span>
                ) : null}
              </span>
              <span className="flex flex-wrap items-center gap-x-3 text-sm sm:contents">
                <span
                  className={cx(
                    "inline-flex items-center gap-1.5",
                    network.status === "ended" ? "text-muted" : "text-fg",
                  )}
                >
                  <span
                    aria-hidden
                    className={cx(
                      "size-1.5 rounded-full",
                      network.status === "live"
                        ? "bg-success"
                        : network.status === "stale"
                          ? "bg-warning"
                          : "bg-faint",
                    )}
                  />
                  {network.status === "live"
                    ? "Live"
                    : network.status === "stale"
                      ? "Not seen lately"
                      : network.ended
                        ? `Ended ${month(network.ended)}`
                        : "Ended"}
                </span>
                <span className="text-muted">
                  {network.since ? `Since ${month(network.since)}` : null}
                </span>
              </span>
            </div>
          </li>
        ))}
      </ul>

      <div className="flex flex-col gap-2">
        <Stats
          items={[
            {
              label: "Traffic",
              value: site.traffic ? trafficText(site.traffic) : "Unknown",
            },
            { label: "DR", value: site.dr ?? "Unknown" },
            {
              label: "Niche",
              value: niche ? (
                nichePages.includes(niche.slug) ? (
                  <Link
                    className={textLink}
                    href={`/ad-networks/niches/${niche.slug}`}
                    prefetch={false}
                  >
                    {niche.name}
                  </Link>
                ) : (
                  niche.name
                )
              ) : (
                "Unknown"
              ),
            },
          ]}
          className="max-sm:[&_dd]:text-base max-sm:[&>div]:px-3"
          minWidth="5.5rem"
        />
        <AhrefsCredit />
      </div>

      {lead && niche ? (
        <p className="text-sm">
          <Link
            className={cx("font-medium", textLink)}
            href={`/ad-networks/${lead.slug}?niche=${niche.slug}`}
            prefetch={false}
          >
            See other {niche.name.toLowerCase()} sites on {lead.name}
          </Link>
          <span aria-hidden className="text-muted">
            {" "}
            →
          </span>
        </p>
      ) : null}
    </>
  );
}
