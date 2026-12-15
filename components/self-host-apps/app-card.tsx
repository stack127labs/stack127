"use client";

import { useState } from "react";
import { Code2 } from "@/components/icons";
import { RecordCard } from "@/components/ui/record-card";
import { StatusDot } from "@/components/ui/results";
import {
  formatDatabaseSummary,
  formatDevelopmentSummary,
  formatInstallSummary,
  formatLatestReleaseSummary,
  formatLicenseFooter,
  formatResourcesCell,
  formatStars,
} from "@/lib/self-host-apps/search";
import type { SelfHostAppRecord } from "@/lib/self-host-apps/types";

function initialsFor(name: string): string {
  const words = name
    .trim()
    .split(/[\s-]+/)
    .filter(Boolean);
  if (words.length >= 2) {
    return `${words[0][0] ?? ""}${words[1][0] ?? ""}`.toUpperCase();
  }
  return name.trim().slice(0, 2).toUpperCase() || "?";
}

export function AppLogoTile({
  src,
  name,
  size = "md",
}: {
  src: string | null;
  name: string;
  size?: "xs" | "sm" | "md" | "lg";
}) {
  const [failed, setFailed] = useState(false);
  const showImage = Boolean(src && !failed);
  const tileClasses =
    size === "xs"
      ? "grid size-6 shrink-0 place-items-center overflow-hidden rounded-[5px] border border-line bg-logo-tile font-display text-[0.625rem] font-bold text-logo-tile-text [&_img]:size-4 [&_img]:object-contain"
      : size === "sm"
        ? "grid size-7 shrink-0 place-items-center overflow-hidden rounded-sm border border-line bg-logo-tile font-display text-xs font-bold text-logo-tile-text [&_img]:size-5 [&_img]:object-contain"
        : size === "lg"
          ? "grid size-12 shrink-0 place-items-center overflow-hidden rounded-lg border border-line bg-logo-tile font-display text-sm font-bold text-logo-tile-text [&_img]:size-7 [&_img]:object-contain"
          : "grid size-full place-items-center overflow-hidden bg-logo-tile font-display text-xs font-bold text-logo-tile-text [&_img]:size-6 [&_img]:object-contain";

  return (
    <span aria-hidden className={tileClasses}>
      {showImage ? (
        <img
          alt=""
          decoding="async"
          height={48}
          loading={size === "lg" ? "eager" : "lazy"}
          onError={() => setFailed(true)}
          src={src ?? ""}
          width={48}
        />
      ) : (
        initialsFor(name)
      )}
    </span>
  );
}

function RepoMark({ host }: { host: string | null }) {
  const isGithub = !host || host.toLowerCase() === "github";
  if (!isGithub) {
    return <Code2 aria-hidden className="size-3.5" />;
  }
  return (
    <svg aria-hidden className="size-3.5 fill-current" viewBox="0 0 16 16">
      <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27s1.36.09 2 .27c1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.01 8.01 0 0 0 16 8c0-4.42-3.58-8-8-8Z" />
    </svg>
  );
}

export function SelfHostAppCard({
  app,
  referenceDate,
}: {
  app: SelfHostAppRecord;
  referenceDate: string;
}) {
  const stars = formatStars(app.stars);
  const dev = formatDevelopmentSummary(app, referenceDate);
  const resources = formatResourcesCell(app);
  const latestRelease = formatLatestReleaseSummary(app, referenceDate);
  const database = formatDatabaseSummary(app.requiresDatabase, app.databaseTypes);
  const installs = formatInstallSummary(app.installMethods, app.dockerSupport, app.composeSupport);
  const license = formatLicenseFooter(app.licenseId, app.licenseLabel, app.sourceModel);
  const primaryCategory = app.categories[0]?.name;
  const repoHostLabel =
    app.sourceCodeHost && app.sourceCodeHost.toLowerCase() !== "github"
      ? `${app.name} source repository`
      : `${app.name} on GitHub`;

  return (
    <RecordCard
      facts={[
        {
          label: "Development",
          value: <StatusDot tone={dev.tone}>{dev.text}</StatusDot>,
        },
        {
          label: "Resources",
          value: <span className="font-mono text-xs">{resources}</span>,
        },
        {
          label: "Latest release",
          value: <span className="font-mono text-xs">{latestRelease}</span>,
        },
        {
          label: "Database",
          value: database,
        },
      ]}
      footer={
        <>
          <span className="flex min-w-0 flex-1 items-center gap-2">
            {app.sourceCodeUrl ? (
              <a
                aria-label={repoHostLabel}
                className="relative z-10 inline-grid size-6 shrink-0 place-items-center rounded border border-line bg-surface-2 text-fg transition-colors hover:border-line-strong hover:text-accent-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-text"
                href={app.sourceCodeUrl}
                rel="noreferrer"
                target="_blank"
                title={repoHostLabel}
              >
                <RepoMark host={app.sourceCodeHost} />
              </a>
            ) : null}
            <span className="truncate">{installs}</span>
          </span>
          <span className="flex max-w-[58%] min-w-0 items-center justify-end gap-1 text-right">
            <span className={license.note ? "truncate" : "truncate font-mono"}>
              {license.label}
            </span>
            {license.note ? (
              <span
                className={
                  license.isWarning
                    ? "shrink-0 whitespace-nowrap text-warning"
                    : "shrink-0 whitespace-nowrap text-faint"
                }
              >
                ({license.note})
              </span>
            ) : null}
          </span>
        </>
      }
      href={`/apps/${app.slug}`}
      icon={<AppLogoTile name={app.name} src={app.iconUrl} />}
      meta={stars ? `★ ${stars}` : undefined}
      name={app.name}
      prefetch={false}
      subtitle={primaryCategory}
      summary={app.summary}
    />
  );
}
