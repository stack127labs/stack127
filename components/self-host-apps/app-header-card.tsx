import Link from "next/link";
import { ArrowUpRight, BookOpen, Code2, Globe } from "@/components/icons";
import { PageHeader } from "@/components/layout/page";
import { Button } from "@/components/ui/button";
import { Callout } from "@/components/ui/content";
import { Breadcrumbs, type Crumb, PageMeta } from "@/components/ui/page-parts";
import { StatusDot } from "@/components/ui/results";
import { formatUtcMediumDate, resolveExactReleaseUrl } from "@/lib/self-host-apps/activity-helpers";
import type { SelfHostAppDetail } from "@/lib/self-host-apps/detail";
import {
  formatDevelopmentSummary,
  formatRelativeAge,
  formatStars,
} from "@/lib/self-host-apps/search";
import { AppLogoTile } from "./app-card";

function StarIcon() {
  return (
    <svg
      aria-hidden
      className="size-3.5 shrink-0 fill-current text-accent-text"
      viewBox="0 0 16 16"
    >
      <path d="M8 .6l2.18 4.42 4.88.71-3.53 3.44.83 4.86L8 11.73l-4.36 2.3.83-4.86L.94 5.73l4.88-.71L8 .6z" />
    </svg>
  );
}

function RepoIcon({ host }: { host: string | null }) {
  const isGithub = !host || host.toLowerCase() === "github";
  if (!isGithub) return <Code2 aria-hidden />;
  return (
    <svg aria-hidden className="size-3.5 fill-current" viewBox="0 0 16 16">
      <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27s1.36.09 2 .27c1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.01 8.01 0 0 0 16 8c0-4.42-3.58-8-8-8Z" />
    </svg>
  );
}

function formatStarsGain(gain: number | null): string | null {
  if (gain === null || !Number.isFinite(gain)) return null;
  if (gain === 0) return "0 / 30d";
  const sign = gain > 0 ? "+" : "-";
  const abs = Math.abs(gain);
  const formatted = abs >= 1000 ? `${(abs / 1000).toFixed(1).replace(/\.0$/, "")}k` : String(abs);
  return `${sign}${formatted} / 30d`;
}

function sourceHostLabel(host: string | null): string {
  if (!host) return "GitHub";
  const normalized = host.toLowerCase();
  if (normalized === "github") return "GitHub";
  if (normalized === "gitlab") return "GitLab";
  if (normalized === "codeberg") return "Codeberg";
  if (normalized === "gitea") return "Gitea";
  return "Source";
}

function statusLabel(status: SelfHostAppDetail["maintenanceStatus"]): string {
  if (status === "active") return "Active";
  if (status === "slow") return "Slow";
  if (status === "stale") return "Stale";
  if (status === "archived") return "Archived";
  return "Unverified";
}

export function SelfHostAppHeaderCard({ app }: { app: SelfHostAppDetail }) {
  const publishedSet = new Set(app.publishedCategorySlugs);
  const primaryCategory = app.categories[0] ?? null;

  const crumbs: Crumb[] = [
    { label: "Self-host apps", href: "/self-host-apps" },
    ...(primaryCategory
      ? [
          {
            label: primaryCategory.name,
            href: publishedSet.has(primaryCategory.slug)
              ? `/self-host-apps/categories/${primaryCategory.slug}`
              : `/self-host-apps?category=${encodeURIComponent(primaryCategory.slug)}`,
          },
        ]
      : []),
    { label: app.name },
  ];

  const starsFormatted = formatStars(app.stars);
  const starsGainFormatted = formatStarsGain(app.starsGain30d);
  const devSummary = formatDevelopmentSummary(
    {
      maintenanceStatus: app.maintenanceStatus,
      lastCommitAt: app.lastCommitAt,
      releasePublishedAt: app.releasePublishedAt,
    },
    app.referenceDate,
  );
  const commitAge = formatRelativeAge(app.lastCommitAt, app.referenceDate);
  const releaseAge = formatRelativeAge(app.releasePublishedAt, app.referenceDate);
  const latestReleaseHref = app.releaseVersion
    ? resolveExactReleaseUrl({
        releaseVersion: app.releaseVersion,
        recentReleases: app.recentReleases,
        sourceCodeUrl: app.sourceCodeUrl,
        sourceCodeHost: app.sourceCodeHost,
        releaseUrl: app.releaseUrl,
      })
    : null;
  const repoYear = app.repoCreatedAt ? new Date(app.repoCreatedAt).getUTCFullYear() : null;
  const docsLink = app.docsUrl ?? app.installDocsUrl;
  const dataUpdatedLabel = formatUtcMediumDate(app.updatedAt);

  const kpiStrip = (
    <dl className="grid w-[min(28rem,calc(100vw-2*var(--gutter)))] grid-cols-2 gap-px overflow-hidden rounded-md border border-line bg-line">
      <div className="flex min-w-0 flex-col gap-0.5 bg-surface px-4 py-3">
        <dt className="flex items-center gap-1.5 text-[0.8125rem] text-muted">
          <StarIcon />
          Stars
        </dt>
        <dd className="tabular truncate font-display text-xl font-semibold text-fg">
          {starsFormatted ?? "-"}
        </dd>
        <dd
          className={
            starsGainFormatted && app.starsGain30d && app.starsGain30d > 0
              ? "tabular truncate font-mono text-xs font-medium text-accent-text"
              : "tabular truncate font-mono text-xs text-faint"
          }
        >
          {starsGainFormatted ?? sourceHostLabel(app.sourceCodeHost)}
        </dd>
      </div>

      <div className="flex min-w-0 flex-col gap-0.5 bg-surface px-4 py-3">
        <dt className="text-[0.8125rem] text-muted">Rank</dt>
        <dd className="tabular truncate font-display text-xl font-semibold text-fg">
          {app.primaryCategoryRank ? `#${app.primaryCategoryRank.rank}` : "-"}
        </dd>
        <dd className="truncate text-xs text-faint">
          {app.primaryCategoryRank ? (
            <>
              of {app.primaryCategoryRank.total} in{" "}
              <Link
                className="text-muted underline decoration-line-strong underline-offset-2 transition-colors hover:text-fg hover:decoration-current"
                href={
                  publishedSet.has(app.primaryCategoryRank.categorySlug)
                    ? `/self-host-apps/categories/${app.primaryCategoryRank.categorySlug}`
                    : `/self-host-apps?category=${encodeURIComponent(app.primaryCategoryRank.categorySlug)}`
                }
                prefetch={false}
              >
                {app.primaryCategoryRank.categoryName}
              </Link>
            </>
          ) : (
            "Uncategorized"
          )}
        </dd>
      </div>

      <div className="flex min-w-0 flex-col gap-0.5 bg-surface px-4 py-3">
        <dt className="text-[0.8125rem] text-muted">Latest Release</dt>
        <dd className="tabular truncate font-mono text-base font-semibold text-fg">
          {app.releaseVersion && latestReleaseHref ? (
            <a
              className="group inline-flex max-w-full items-center gap-1 text-fg transition-colors hover:text-accent-text"
              href={latestReleaseHref}
              rel="noopener noreferrer"
              target="_blank"
              title={`Open ${app.releaseVersion} release notes`}
            >
              <span className="truncate underline decoration-line-strong underline-offset-4 transition-colors group-hover:decoration-current">
                {app.releaseVersion}
              </span>
              <ArrowUpRight
                aria-hidden
                className="size-3.5 shrink-0 text-faint transition-colors group-hover:text-accent-text"
              />
            </a>
          ) : (
            (app.releaseVersion ?? "No release")
          )}
        </dd>
        <dd className="truncate text-xs text-faint">
          {releaseAge ?? (repoYear ? `Since ${repoYear}` : "Unverified")}
        </dd>
      </div>

      <div className="flex min-w-0 flex-col gap-0.5 bg-surface px-4 py-3">
        <dt className="text-[0.8125rem] text-muted">Status</dt>
        <dd className="truncate pt-0.5">
          <StatusDot className="font-medium" tone={devSummary.tone}>
            {statusLabel(app.maintenanceStatus)}
          </StatusDot>
        </dd>
        <dd className="truncate text-xs text-faint">
          {commitAge ? `Commit ${commitAge}` : "Not tracked"}
        </dd>
      </div>
    </dl>
  );

  return (
    <>
      <PageHeader
        above={<Breadcrumbs items={crumbs} />}
        actions={kpiStrip}
        below={
          <div className="flex flex-col gap-3">
            {app.categories.length > 0 ? (
              <div className="flex flex-wrap items-center gap-1.5">
                {app.categories.map((cat) => {
                  const href = publishedSet.has(cat.slug)
                    ? `/self-host-apps/categories/${cat.slug}`
                    : `/self-host-apps?category=${encodeURIComponent(cat.slug)}`;
                  return (
                    <Link
                      className="inline-flex h-6 items-center rounded bg-surface-2 px-2.5 text-xs font-medium text-muted transition-colors hover:text-fg"
                      href={href}
                      key={cat.slug}
                      prefetch={false}
                    >
                      {cat.name}
                    </Link>
                  );
                })}
              </div>
            ) : null}

            <div className="flex flex-wrap items-center gap-2">
              {app.sourceCodeUrl ? (
                <Button
                  external
                  href={app.sourceCodeUrl}
                  icon={<RepoIcon host={app.sourceCodeHost} />}
                  size="sm"
                  variant="primary"
                >
                  {sourceHostLabel(app.sourceCodeHost)}
                </Button>
              ) : null}
              {app.websiteUrl ? (
                <Button
                  external
                  href={app.websiteUrl}
                  icon={<Globe aria-hidden />}
                  size="sm"
                  variant={app.sourceCodeUrl ? "secondary" : "primary"}
                >
                  Website
                </Button>
              ) : null}
              {docsLink ? (
                <Button
                  external
                  href={docsLink}
                  icon={<BookOpen aria-hidden />}
                  size="sm"
                  variant="secondary"
                >
                  Docs
                </Button>
              ) : null}
            </div>

            {dataUpdatedLabel && app.updatedAt ? (
              <PageMeta
                items={[
                  <span key="data-updated">
                    App data updated{" "}
                    <time dateTime={app.updatedAt.slice(0, 10)}>{dataUpdatedLabel}</time>
                  </span>,
                ]}
              />
            ) : null}
          </div>
        }
        description={app.summary || undefined}
        title={
          <span className="inline-flex flex-wrap items-center gap-3">
            <AppLogoTile name={app.name} size="lg" src={app.iconUrl} />
            <span>{app.name}</span>
          </span>
        }
      />

      {app.maintenanceStatus === "archived" ? (
        <Callout className="mb-8" title="Archived upstream" tone="danger">
          This repository is archived and no longer receives updates. Check active alternatives
          before deploying.
        </Callout>
      ) : null}
    </>
  );
}
