"use client";

import Link from "next/link";
import { useId, useMemo, useState } from "react";
import { ArrowRight, ArrowUpRight } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { SectionHeader } from "@/components/ui/page-parts";
import { Badge, DetailList, StatusDot } from "@/components/ui/results";
import { TextField } from "@/components/ui/text-field";
import {
  filterSoftwareLicenses,
  type LicenseEntry,
  licenseSections,
  softwareLicenses,
} from "@/lib/software-licenses/data";

const numberFormat = new Intl.NumberFormat("en-US");

function LicenseCard({ license, appCount }: { license: LicenseEntry; appCount: number }) {
  const showSpdx = Boolean(license.spdx && license.spdx !== license.name);

  return (
    <article
      className="flex h-full scroll-mt-24 flex-col gap-3.5 rounded-lg border border-line bg-surface p-4 md:p-5"
      id={license.id}
    >
      <header className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="text-base leading-snug font-semibold text-fg">
            {license.name}
            {showSpdx ? (
              <span className="ml-2 font-mono text-xs font-normal text-faint">{license.spdx}</span>
            ) : null}
          </h3>
        </div>
        <Badge tone={license.tag.tone}>{license.tag.label}</Badge>
      </header>

      <DetailList
        className="[&>div]:items-baseline [&>div]:py-2 [&>div]:@sm:grid-cols-[7.25rem_minmax(0,1fr)] [&_dd]:text-sm [&_dt]:text-[0.8125rem]"
        items={[
          {
            label: "Self-host",
            value: <StatusDot tone={license.selfHost.tone}>{license.selfHost.text}</StatusDot>,
          },
          {
            label: "Company use",
            value: <StatusDot tone={license.companyUse.tone}>{license.companyUse.text}</StatusDot>,
          },
          {
            label: "Offer as SaaS",
            value: <StatusDot tone={license.service.tone}>{license.service.text}</StatusDot>,
          },
          {
            label: "Share changes",
            value: (
              <StatusDot tone={license.shareChanges.tone}>{license.shareChanges.text}</StatusDot>
            ),
          },
        ]}
      />

      <p className="text-sm leading-relaxed text-muted">{license.description}</p>

      {appCount > 0 || license.officialUrl ? (
        <footer className="mt-auto flex flex-wrap items-center justify-between gap-3 border-t border-line pt-3">
          {appCount > 0 ? (
            <Link
              className="inline-flex h-8 items-center gap-1.5 rounded-md border border-line bg-surface-2 px-3 text-xs font-medium text-fg transition-colors hover:border-line-strong hover:text-accent-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-text"
              href={`/self-host-apps?license=${license.id}`}
              prefetch={false}
            >
              <span>
                Browse{" "}
                <span className="tabular font-mono text-accent-text">
                  {numberFormat.format(appCount)}
                </span>{" "}
                {appCount === 1 ? "app" : "apps"}
              </span>
              <ArrowRight aria-hidden className="size-3.5 text-muted" />
            </Link>
          ) : (
            <span />
          )}

          {license.officialUrl ? (
            <a
              className="inline-flex items-center gap-1 text-xs text-muted underline decoration-line-strong underline-offset-3 transition-colors hover:text-fg hover:decoration-current focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-text"
              href={license.officialUrl}
              rel="noreferrer"
              target="_blank"
            >
              <span>{license.officialLinkLabel ?? "License text"}</span>
              <ArrowUpRight aria-hidden className="size-3.5" />
            </a>
          ) : null}
        </footer>
      ) : null}
    </article>
  );
}

export function LicenseDirectory({
  byLicenseId,
  totalApps,
}: {
  byLicenseId: Record<string, number>;
  totalApps: number;
}) {
  const [queryText, setQueryText] = useState("");
  const searchInputId = useId();

  const clearQuery = () => {
    setQueryText("");
    document.getElementById(searchInputId)?.focus();
  };

  const filtered = useMemo(() => filterSoftwareLicenses(queryText), [queryText]);

  const sections = useMemo(
    () =>
      licenseSections
        .map((section) => ({
          section,
          items: filtered.filter((entry) => entry.section === section.id),
        }))
        .filter((group) => group.items.length > 0),
    [filtered],
  );

  const isFiltering = queryText.trim().length > 0;
  const statusLine = isFiltering
    ? `${filtered.length} of ${softwareLicenses.length} licenses match "${queryText.trim()}"`
    : totalApps > 0
      ? `${softwareLicenses.length} licenses across ${numberFormat.format(totalApps)} self-hosted apps`
      : `${softwareLicenses.length} licenses`;

  return (
    <div className="flex flex-col gap-10">
      <div className="flex flex-col gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <div className="w-full max-w-md flex-1">
            <TextField
              autoComplete="off"
              hideLabel
              id={searchInputId}
              label="Filter software licenses"
              onChange={(event) => setQueryText(event.target.value)}
              placeholder="Filter licenses (MIT, AGPL, BSL, SaaS...)"
              spellCheck={false}
              type="search"
              value={queryText}
            />
          </div>
          {isFiltering ? (
            <Button onClick={clearQuery} variant="ghost">
              Clear
            </Button>
          ) : null}
        </div>
        <p aria-atomic="true" aria-live="polite" className="tabular text-[0.8125rem] text-muted">
          {statusLine}
        </p>
      </div>

      {sections.length > 0 ? (
        <div className="flex flex-col gap-12">
          {sections.map(({ section, items }) => (
            <section aria-labelledby={`section-${section.id}`} key={section.id}>
              <SectionHeader
                id={`section-${section.id}`}
                note={section.intro}
                title={
                  <span className="inline-flex flex-wrap items-baseline gap-2.5">
                    <span>{section.title}</span>
                    <span className="tabular font-mono text-xs font-normal text-faint">
                      {items.length} {items.length === 1 ? "license" : "licenses"}
                    </span>
                  </span>
                }
              />
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {items.map((license) => (
                  <LicenseCard
                    appCount={byLicenseId[license.id] ?? 0}
                    key={license.id}
                    license={license}
                  />
                ))}
              </div>
            </section>
          ))}
        </div>
      ) : (
        <EmptyState
          action={<Button onClick={clearQuery}>Show all {softwareLicenses.length} licenses</Button>}
          description="Try a shorter name like MIT, AGPL, GPL, BSL, or SaaS."
          title="No licenses match that filter"
        />
      )}
    </div>
  );
}
