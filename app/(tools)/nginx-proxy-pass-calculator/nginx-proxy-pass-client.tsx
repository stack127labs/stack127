"use client";

import { type FormEvent, useState } from "react";
import { ActionButton } from "@/components/ui/action-button";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/choices";
import { CodeBlock } from "@/components/ui/code-block";
import { Disclosure } from "@/components/ui/disclosure";
import { EmptyState } from "@/components/ui/empty-state";
import { DetailList, PrimaryResult, StatusDot } from "@/components/ui/results";
import { Select } from "@/components/ui/select";
import { StatusMessage } from "@/components/ui/status-message";
import { cx } from "@/components/ui/styles";
import { TextField } from "@/components/ui/text-field";
import {
  calculateProxyPassUri,
  type LocationType,
  type ProxyPassResult,
  type RewriteState,
} from "@/lib/nginx/proxy-pass-uri";

const SAMPLE = {
  requestTarget: "/api/v1/users?active=1",
  locationType: "prefix" as LocationType,
  location: "/api/",
  proxyPass: "http://127.0.0.1:3000/",
  rewriteState: "none" as RewriteState,
};

const UNKNOWN_MESSAGES: Record<Extract<ProxyPassResult, { status: "unknown" }>["reason"], string> =
  {
    "regex-location":
      "Regex locations (~ / ~*) cannot use a URI part in proxy_pass; NGINX forwards the full request URI or requires variables/rewrite rules.",
    "named-location":
      "Named locations (@name) do not perform URI replacement; NGINX forwards the unchanged URI to the upstream.",
    variables:
      "When proxy_pass contains NGINX variables ($...), NGINX evaluates the full target at runtime instead of static prefix substitution.",
    "rewrite-break":
      "A rewrite ... break directive inside the location overrides the URI before proxy_pass runs.",
    "rewrite-last":
      "A rewrite ... last directive restarts location matching, so this location may not proxy the request.",
    "rewrite-other":
      "An active rewrite rule in this location alters how the URI reaches proxy_pass.",
    "proxy-query":
      "Query strings inside proxy_pass alter argument handling outside static replacement.",
    "normalization-sensitive":
      "Paths containing %, backslashes, dot segments (..), or repeated slashes (//) depend on NGINX URI normalization before matching.",
  };

function parseProxyRemainder(proxyPass: string): string {
  const match = proxyPass.trim().match(/^https?:\/\/[^/?#]+(.*)$/i);
  return match ? match[1] : "";
}

function toggleTrailingSlash(proxyPass: string, wantSlash: boolean): string {
  const trimmed = proxyPass.trim();
  const match = trimmed.match(/^(https?:\/\/[^/?#]+)(.*)$/i);
  if (!match) return proxyPass;
  const [, authority, remainder] = match;
  if (wantSlash) {
    if (!remainder) return `${authority}/`;
    return remainder.endsWith("/") ? trimmed : `${trimmed}/`;
  }
  if (!remainder || remainder === "/") return authority;
  return remainder.endsWith("/") ? `${authority}${remainder.slice(0, -1)}` : trimmed;
}

function buildNginxSnippet(
  locationType: LocationType,
  location: string,
  proxyPass: string,
): string {
  const loc = location.trim() || "/";
  const target = proxyPass.trim() || "http://127.0.0.1:3000/";
  const directive =
    locationType === "exact"
      ? `location = ${loc}`
      : locationType === "regex"
        ? `location ~ ${loc}`
        : `location ${loc}`;

  return `${directive} {
    proxy_pass ${target};
    proxy_set_header Host $host;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
}`;
}

export function NginxProxyPassClient() {
  const [requestTarget, setRequestTarget] = useState("");
  const [locationType, setLocationType] = useState<LocationType>("prefix");
  const [location, setLocation] = useState("");
  const [proxyPass, setProxyPass] = useState("");
  const [rewriteState, setRewriteState] = useState<RewriteState>("none");
  const [shown, setShown] = useState<{
    result: ProxyPassResult;
    locationType: LocationType;
    location: string;
    proxyPass: string;
  } | null>(null);
  const [stale, setStale] = useState(false);

  const dirty = requestTarget.trim() !== "" || location.trim() !== "" || proxyPass.trim() !== "";
  const remainder = parseProxyRemainder(proxyPass);
  const trailingSlash = remainder.endsWith("/");

  function runCalc(next: {
    requestTarget: string;
    locationType: LocationType;
    location: string;
    proxyPass: string;
    rewriteState: RewriteState;
  }) {
    const result = calculateProxyPassUri({ ...next, compareSlash: true });
    setShown({
      result,
      locationType: next.locationType,
      location: next.location,
      proxyPass: next.proxyPass,
    });
    setStale(false);
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    runCalc({ requestTarget, locationType, location, proxyPass, rewriteState });
  }

  function loadExample() {
    setRequestTarget(SAMPLE.requestTarget);
    setLocationType(SAMPLE.locationType);
    setLocation(SAMPLE.location);
    setProxyPass(SAMPLE.proxyPass);
    setRewriteState(SAMPLE.rewriteState);
    runCalc(SAMPLE);
  }

  function reset() {
    setRequestTarget("");
    setLocationType("prefix");
    setLocation("");
    setProxyPass("");
    setRewriteState("none");
    setShown(null);
    setStale(false);
  }

  const errors = shown?.result.status === "invalid" ? shown.result.errors : {};
  const success = shown?.result.status === "success" ? shown.result : null;
  const shownTrailing = shown ? parseProxyRemainder(shown.proxyPass).endsWith("/") : false;
  const hasDoubleSlash = success ? success.trace.finalPath.includes("//") : false;

  const switchHint = trailingSlash
    ? "URI ends with / — matched location prefix is replaced"
    : remainder.length > 0
      ? `Path "${remainder}" has no trailing /, but still replaces matched prefix`
      : "No URI part — original request path is forwarded unchanged";

  return (
    <div className="grid gap-10 border-t border-line pt-7 @3xl:grid-cols-[17.5rem_minmax(0,1fr)] @3xl:gap-10">
      <form
        className="flex min-w-0 flex-col gap-3.5 @3xl:border-r @3xl:border-line @3xl:pr-8"
        noValidate
        onSubmit={handleSubmit}
      >
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs text-muted">NGINX rule</span>
          <button
            className="cursor-pointer text-xs text-muted underline decoration-line-strong underline-offset-2 hover:text-fg"
            onClick={loadExample}
            type="button"
          >
            Load example
          </button>
        </div>

        <TextField
          autoComplete="off"
          error={errors.requestTarget}
          label="Incoming request"
          onChange={(event) => {
            setRequestTarget(event.target.value);
            if (shown) setStale(true);
          }}
          placeholder="/api/v1/users?active=1"
          spellCheck={false}
          value={requestTarget}
        />

        <Select
          error={errors.locationType}
          label="Location modifier"
          onChange={(value) => {
            if (value === "prefix" || value === "exact" || value === "regex" || value === "named") {
              setLocationType(value);
              if (shown) setStale(true);
            }
          }}
          options={[
            { value: "prefix", label: "Prefix (none)" },
            { value: "exact", label: "Exact (=)" },
            { value: "regex", label: "Regex (~ / ~*)" },
            { value: "named", label: "Named (@name)" },
          ]}
          value={locationType}
        />

        <TextField
          autoComplete="off"
          error={errors.location}
          label="Location path"
          onChange={(event) => {
            setLocation(event.target.value);
            if (shown) setStale(true);
          }}
          placeholder="/api/"
          spellCheck={false}
          value={location}
        />

        <TextField
          autoComplete="off"
          error={errors.proxyPass}
          label="proxy_pass target"
          onChange={(event) => {
            setProxyPass(event.target.value);
            if (shown) setStale(true);
          }}
          placeholder="http://127.0.0.1:3000/"
          spellCheck={false}
          value={proxyPass}
        />

        <Switch
          checked={trailingSlash}
          description={switchHint}
          label="Trailing slash on proxy_pass"
          onChange={(event) => {
            const nextProxy = toggleTrailingSlash(
              proxyPass || "http://127.0.0.1:3000",
              event.target.checked,
            );
            setProxyPass(nextProxy);
            if (shown) setStale(true);
          }}
        />

        <Disclosure title="Rewrite directives (optional)">
          <Select
            error={errors.rewriteState}
            label="Active rewrite rule"
            onChange={(value) => {
              if (value === "none" || value === "break" || value === "last" || value === "other") {
                setRewriteState(value);
                if (shown) setStale(true);
              }
            }}
            options={[
              { value: "none", label: "None (default)" },
              { value: "break", label: "rewrite ... break" },
              { value: "last", label: "rewrite ... last" },
              { value: "other", label: "Other rewrite" },
            ]}
            value={rewriteState}
          />
        </Disclosure>

        <div className="flex items-center gap-2 pt-1">
          <Button className="flex-1" type="submit" variant="primary">
            Calculate
          </Button>
          {dirty || shown ? (
            <Button onClick={reset} size="md" type="button" variant="ghost">
              Reset
            </Button>
          ) : null}
        </div>
      </form>

      <section aria-label="Upstream URI result" className="min-w-0">
        {stale ? (
          <StatusMessage className="mb-4" tone="neutral">
            Rule changed. Click Calculate to update.
          </StatusMessage>
        ) : null}

        {!shown ? (
          <div className="py-6 @3xl:py-12">
            <EmptyState
              action={
                <Button onClick={loadExample} size="sm" variant="secondary">
                  Try /api/v1/users example
                </Button>
              }
              description="Traces exact upstream URLs produced by NGINX location matching and trailing-slash proxy_pass rules, catching double-slash traps."
              title="Enter a request, location, and proxy_pass URL"
            />
          </div>
        ) : shown.result.status === "invalid" ? (
          <StatusMessage tone="danger">
            Fix the highlighted field{Object.keys(errors).length === 1 ? "" : "s"} to calculate the
            upstream URL.
          </StatusMessage>
        ) : shown.result.status === "unknown" ? (
          <div className="flex flex-col gap-5">
            <StatusMessage tone="warning">{UNKNOWN_MESSAGES[shown.result.reason]}</StatusMessage>
            <CodeBlock
              code={buildNginxSnippet(shown.locationType, shown.location, shown.proxyPass)}
              highlight={(line) => line.trimStart().startsWith("proxy_pass")}
              language="nginx"
              title="nginx.conf snippet"
            />
          </div>
        ) : success ? (
          <div className={cx("flex flex-col gap-6 transition-opacity", stale && "opacity-60")}>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <PrimaryResult
                label="Upstream receives"
                lead={
                  success.trace.proxyUriPresence === "present"
                    ? `Matched "${success.trace.matchedLocation}" replaced by "${success.trace.replacementUri}"`
                    : "No URI part in proxy_pass — original request path forwarded unchanged"
                }
                tone="accent"
                value={
                  <span className="break-all font-mono text-xl font-semibold sm:text-2xl">
                    {success.finalUrl}
                  </span>
                }
              />
              <ActionButton kind="copy" label="Copy URL" size="sm" text={success.finalUrl} />
            </div>

            <DetailList
              items={[
                {
                  label: shownTrailing ? "With trailing /" : "Without trailing /",
                  value: (
                    <span className="break-all font-mono text-xs text-fg">
                      {success.trace.finalPath}
                      {success.trace.requestArguments ? `?${success.trace.requestArguments}` : ""}{" "}
                      <span className="text-faint">
                        (
                        {success.trace.proxyUriPresence === "present"
                          ? `replaces ${success.trace.matchedLocation}`
                          : `keeps ${success.trace.matchedLocation}`}
                        )
                      </span>
                    </span>
                  ),
                },
                ...(success.comparison
                  ? [
                      {
                        label: shownTrailing ? "Without trailing /" : "With trailing /",
                        value: (
                          <span className="break-all font-mono text-xs text-muted">
                            {success.comparison.finalUrl}
                          </span>
                        ),
                      },
                    ]
                  : []),
                {
                  label: "Double-slash risk",
                  value: hasDoubleSlash ? (
                    <StatusDot tone="warning">
                      Double slash in {success.trace.finalPath} — align trailing slashes
                    </StatusDot>
                  ) : (
                    <StatusDot tone="success">None</StatusDot>
                  ),
                },
                {
                  label: "Retained suffix",
                  value: (
                    <span className="font-mono text-xs">
                      {success.trace.retainedSuffix || "(empty)"}
                    </span>
                  ),
                },
              ]}
            />

            <CodeBlock
              code={buildNginxSnippet(shown.locationType, shown.location, shown.proxyPass)}
              highlight={(line) => line.trimStart().startsWith("proxy_pass")}
              language="nginx"
              title="nginx.conf snippet"
            />
          </div>
        ) : null}
      </section>
    </div>
  );
}
