"use client";

import { type ReactNode, useMemo, useState } from "react";
import {
  Activity,
  ArrowUpRight,
  CircleAlert,
  CircleCheck,
  Code2,
  GitFork,
  GitMerge,
  Tag,
  Users,
} from "@/components/icons";
import { Button } from "@/components/ui/button";
import { Chart } from "@/components/ui/chart";
import { ChoiceGroup } from "@/components/ui/choices";
import { SectionHeader } from "@/components/ui/page-parts";
import { cx } from "@/components/ui/styles";
import {
  buildHeatmapCells,
  buildLanguageBreakdown,
  computeIssueCloseRate,
  computeReleaseCadenceLabel,
  formatCompactCount,
  formatMonthYear,
  formatRepoSizeKb,
  formatShortUtcDate,
  formatSignedCompactDelta,
  formatTrendTickValue,
  resolveAllReleasesUrl,
  type SelfHostCommitActivity,
  type SelfHostMetricPoint,
} from "@/lib/self-host-apps/activity-helpers";
import type { SelfHostAppDetail } from "@/lib/self-host-apps/detail";
import { formatRelativeAge } from "@/lib/self-host-apps/search";

const LANG_COLORS = [
  "var(--data-3)",
  "var(--data-2)",
  "var(--data-5)",
  "var(--data-1)",
  "var(--text-faint)",
] as const;

const HEATMAP_LEVEL_CLASSES = [
  "bg-fg/[0.06] dark:bg-fg/[0.06]",
  "bg-[#cbe49a] dark:bg-[#2a4014]",
  "bg-[#9dd147] dark:bg-[#4d731c]",
  "bg-[#63a40f] dark:bg-[#80bc25]",
  "bg-[#3a7000] dark:bg-[#bafc3c]",
] as const;

const MIN_TREND_POINTS = 7;
const TREND_STAGE_HEIGHT_PX = 196;

type HealthMetric = {
  key: string;
  label: string;
  icon: ReactNode;
  value: string;
  note: ReactNode | null;
  noteMono?: boolean;
};

type TrendTabId = "commits" | "stars" | "forks" | "openIssues" | "mergedPrs" | "dockerPulls";

type TrendSeriesTab = {
  id: Exclude<TrendTabId, "commits">;
  label: string;
  heading: string;
  seriesName: string;
  points: readonly SelfHostMetricPoint[];
  delta30d: number | null;
  goodDirection: "up" | "down";
  extraNote?: string | null;
};

type ActivityTab = { id: "commits"; label: string; heading: string } | TrendSeriesTab;

function CommitHeatmapBody({
  activity,
  matchedHeight,
}: {
  activity: SelfHostCommitActivity;
  matchedHeight: boolean;
}) {
  const { monthLabels, cells } = useMemo(() => buildHeatmapCells(activity), [activity]);
  const [hoveredTip, setHoveredTip] = useState<string | null>(null);
  const weekCount = activity.weeks.length;

  return (
    <div className={cx("flex flex-col justify-between", matchedHeight && "sm:h-[228px]")}>
      {matchedHeight ? (
        <div className="mb-2 flex min-h-5 flex-wrap items-baseline justify-between gap-2 text-xs">
          <span className={cx("text-muted", hoveredTip && "tabular font-mono text-fg")}>
            {hoveredTip ?? "52-week commit cadence"}
          </span>
          <span className="tabular font-mono text-muted">
            {activity.total52w.toLocaleString("en-US")} commits · {activity.activeWeeks52w}/
            {weekCount} active weeks
          </span>
        </div>
      ) : null}

      <div className={cx("flex flex-col justify-between", matchedHeight && "sm:h-[196px]")}>
        <div
          className={cx(
            "overflow-x-auto pb-0.5",
            matchedHeight && "flex flex-1 flex-col justify-center",
          )}
        >
          <div className="min-w-[540px]">
            <div
              aria-hidden
              className="mb-1.5 grid h-3.5 gap-[2.5px] pl-6 text-[0.625rem] leading-none text-faint"
              style={{ gridTemplateColumns: `repeat(${weekCount}, minmax(0, 1fr))` }}
            >
              {monthLabels.map((label, idx) => (
                <span className="overflow-visible whitespace-nowrap" key={idx}>
                  {label}
                </span>
              ))}
            </div>

            <div className="flex items-stretch gap-1.5">
              <div
                aria-hidden
                className="grid w-[18px] shrink-0 grid-rows-7 items-center gap-[2.5px] text-[0.59375rem] leading-none text-faint"
              >
                <span />
                <span>M</span>
                <span />
                <span>W</span>
                <span />
                <span>F</span>
                <span />
              </div>

              <div
                className="grid min-w-0 flex-1 grid-flow-col grid-rows-7 gap-[2.5px]"
                style={{ gridTemplateColumns: `repeat(${weekCount}, minmax(0, 1fr))` }}
              >
                {cells.map((cell) => (
                  <button
                    aria-label={cell.tip}
                    className={cx(
                      "aspect-square w-full cursor-default rounded-[2px] border-0 p-0 transition-shadow hover:outline hover:outline-1.5 hover:outline-offset-[0.5px] hover:outline-fg focus-visible:outline focus-visible:outline-1.5 focus-visible:outline-fg",
                      HEATMAP_LEVEL_CLASSES[cell.level],
                    )}
                    key={cell.key}
                    onClick={() => setHoveredTip(cell.tip)}
                    onMouseEnter={() => setHoveredTip(cell.tip)}
                    onMouseLeave={() => setHoveredTip(null)}
                    tabIndex={-1}
                    title={cell.tip}
                    type="button"
                  />
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-[0.6875rem] text-faint">
          <span className="tabular font-mono">
            {matchedHeight
              ? "Hover a day to inspect commits"
              : (hoveredTip ?? "Hover a day to inspect commits")}
          </span>
          <span aria-hidden className="inline-flex items-center gap-1">
            <span>Less</span>
            {HEATMAP_LEVEL_CLASSES.map((cls, idx) => (
              <span className={cx("inline-block size-2.5 rounded-[2px]", cls)} key={idx} />
            ))}
            <span>More</span>
          </span>
        </div>
      </div>
    </div>
  );
}

function TrendSeriesChart({ tab, matchedHeight }: { tab: TrendSeriesTab; matchedHeight: boolean }) {
  const { labels, series, formatValue, firstValue, lastValue, firstDate, lastDate } =
    useMemo(() => {
      let min = Number.POSITIVE_INFINITY;
      let max = Number.NEGATIVE_INFINITY;
      for (const point of tab.points) {
        if (point.value < min) min = point.value;
        if (point.value > max) max = point.value;
      }
      const span = Number.isFinite(min) && Number.isFinite(max) ? Math.max(0, max - min) : 0;
      const safeMax = Number.isFinite(max) ? max : 0;
      return {
        labels: tab.points.map((point) => formatShortUtcDate(point.recordedOn)),
        series: [{ name: tab.seriesName, values: tab.points.map((point) => point.value) }],
        formatValue: (value: number) => formatTrendTickValue(value, safeMax, span),
        firstValue: tab.points[0]?.value ?? 0,
        lastValue: tab.points[tab.points.length - 1]?.value ?? 0,
        firstDate: tab.points[0]?.recordedOn ?? "",
        lastDate: tab.points[tab.points.length - 1]?.recordedOn ?? "",
      };
    }, [tab.points, tab.seriesName]);

  const deltaText = formatSignedCompactDelta(tab.delta30d);
  const deltaPositive =
    tab.delta30d !== null &&
    ((tab.goodDirection === "up" && tab.delta30d > 0) ||
      (tab.goodDirection === "down" && tab.delta30d < 0));

  const firstFmt = formatCompactCount(firstValue) ?? String(firstValue);
  const lastFmt = formatCompactCount(lastValue) ?? String(lastValue);

  return (
    <div className={cx("flex flex-col justify-between", matchedHeight && "sm:h-[228px]")}>
      {matchedHeight ? (
        <div className="mb-2 flex min-h-5 flex-wrap items-baseline justify-between gap-2 text-xs">
          <span className="tabular font-mono text-muted">
            {tab.heading} · {firstFmt} to {lastFmt}
          </span>
          <span className="tabular inline-flex flex-wrap items-baseline gap-2 font-mono text-muted">
            {deltaText ? (
              <span className={cx(deltaPositive ? "text-accent-text" : "text-muted")}>
                {deltaText}
              </span>
            ) : (
              <span>{tab.points.length}d tracked</span>
            )}
            {tab.extraNote ? <span className="text-faint">· {tab.extraNote}</span> : null}
          </span>
        </div>
      ) : null}

      <div className="h-[196px]">
        <Chart
          format={formatValue}
          height={TREND_STAGE_HEIGHT_PX}
          label={`${tab.heading} from ${formatShortUtcDate(firstDate, true)} to ${formatShortUtcDate(lastDate, true)}`}
          labels={labels}
          scaled
          series={series}
          type="area"
        />
      </div>
    </div>
  );
}

function ActivityTrendsBand({
  commitActivity,
  tabs,
}: {
  commitActivity: SelfHostCommitActivity | null;
  tabs: readonly ActivityTab[];
}) {
  const [selectedId, setSelectedId] = useState<TrendTabId>(tabs[0]?.id ?? "commits");
  const activeTab = tabs.find((tab) => tab.id === selectedId) ?? tabs[0];
  if (!activeTab) return null;

  const hasMultipleTabs = tabs.length > 1;
  const singleCommitSummary =
    !hasMultipleTabs && activeTab.id === "commits" && commitActivity
      ? `${commitActivity.total52w.toLocaleString("en-US")} commits · ${commitActivity.activeWeeks52w}/${commitActivity.weeks.length} active weeks`
      : null;

  const singleTrendDelta =
    !hasMultipleTabs && activeTab.id !== "commits"
      ? formatSignedCompactDelta(activeTab.delta30d)
      : null;
  const singleTrendRange =
    !hasMultipleTabs && activeTab.id !== "commits"
      ? `${formatCompactCount(activeTab.points[0]?.value ?? 0)} to ${formatCompactCount(activeTab.points[activeTab.points.length - 1]?.value ?? 0)}`
      : null;

  return (
    <div className="py-5">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2.5">
        <h3 className="inline-flex items-center gap-2 text-sm font-semibold text-fg">
          <Activity aria-hidden className="size-4 shrink-0 text-faint" />
          {hasMultipleTabs ? "Activity & trends" : activeTab.heading}
        </h3>

        {hasMultipleTabs ? (
          <ChoiceGroup
            choices={tabs.map((tab) => ({ value: tab.id, label: tab.label }))}
            className="max-w-full overflow-x-auto [scrollbar-width:none]"
            hideLabel
            label="Activity and trend charts"
            look="segmented"
            onChange={(next) => setSelectedId(next as TrendTabId)}
            value={activeTab.id}
          />
        ) : singleCommitSummary ? (
          <span className="tabular font-mono text-xs text-muted">{singleCommitSummary}</span>
        ) : singleTrendRange ? (
          <span className="tabular font-mono text-xs text-muted">
            {singleTrendRange}
            {singleTrendDelta ? (
              <span className="ml-2 text-accent-text">{singleTrendDelta}</span>
            ) : null}
          </span>
        ) : null}
      </div>

      {activeTab.id === "commits" && commitActivity ? (
        <CommitHeatmapBody activity={commitActivity} matchedHeight={hasMultipleTabs} />
      ) : activeTab.id !== "commits" ? (
        <TrendSeriesChart matchedHeight={hasMultipleTabs} tab={activeTab} />
      ) : null}
    </div>
  );
}

function RepoMetadataList({
  createdLabel,
  repoSizeLabel,
  publisherName,
  className,
}: {
  createdLabel: string | null;
  repoSizeLabel: string | null;
  publisherName: string | null;
  className?: string;
}) {
  const rows = [
    ...(createdLabel
      ? [{ key: "created", label: "Created", value: createdLabel, mono: true }]
      : []),
    ...(repoSizeLabel
      ? [{ key: "size", label: "Repo size", value: repoSizeLabel, mono: true }]
      : []),
    ...(publisherName ? [{ key: "maintainer", label: "Maintainer", value: publisherName }] : []),
  ];
  if (rows.length === 0) return null;

  return (
    <dl className={cx("divide-y divide-line border-t border-line", className)}>
      {rows.map((row) => (
        <div
          className="flex items-center justify-between gap-3 py-2 text-[0.8125rem]"
          key={row.key}
        >
          <dt className="shrink-0 text-muted">{row.label}</dt>
          <dd
            className={cx(
              "min-w-0 truncate text-right font-medium text-fg",
              row.mono && "tabular font-mono text-xs",
            )}
          >
            {row.value}
          </dd>
        </div>
      ))}
    </dl>
  );
}

export function SelfHostActivitySection({ app }: { app: SelfHostAppDetail }) {
  const closeRate = computeIssueCloseRate(app.closedIssues, app.openIssues);
  const forksText = formatCompactCount(app.forks);
  const hostLabel =
    app.sourceCodeHost?.toLowerCase() === "gitlab"
      ? "GitLab forks"
      : app.sourceCodeHost?.toLowerCase() === "codeberg"
        ? "Codeberg forks"
        : "GitHub forks";

  const healthMetrics: HealthMetric[] = [];
  if (app.contributorsCount !== null && app.contributorsCount > 0) {
    healthMetrics.push({
      key: "contributors",
      label: "Contributors",
      icon: <Users aria-hidden className="size-3.5 shrink-0 text-faint" />,
      value: formatCompactCount(app.contributorsCount) ?? String(app.contributorsCount),
      note: app.commitActivity
        ? `${app.commitActivity.activeWeeks52w}/${app.commitActivity.weeks.length} active wks`
        : "All-time authors",
      noteMono: Boolean(app.commitActivity),
    });
  }
  const closedIssuesDeltaText =
    app.closedIssuesGain30d !== null && app.closedIssuesGain30d > 0
      ? formatSignedCompactDelta(app.closedIssuesGain30d)
      : null;
  const openIssuesDeltaText = formatSignedCompactDelta(app.openIssuesDelta30d);
  const mergedPrsDeltaText =
    app.mergedPrsGain30d !== null && app.mergedPrsGain30d > 0
      ? formatSignedCompactDelta(app.mergedPrsGain30d)
      : null;
  const forksDeltaText =
    app.forksGain30d !== null && app.forksGain30d > 0
      ? formatSignedCompactDelta(app.forksGain30d)
      : null;

  if (closeRate !== null && app.closedIssues !== null) {
    const closedFmt = formatCompactCount(app.closedIssues) ?? String(app.closedIssues);
    const openFmt =
      app.openIssues !== null
        ? (formatCompactCount(app.openIssues) ?? String(app.openIssues))
        : null;
    healthMetrics.push({
      key: "issues",
      label: "Issues closed",
      icon: <CircleCheck aria-hidden className="size-3.5 shrink-0 text-faint" />,
      value: `${closeRate}%`,
      note: closedIssuesDeltaText ? (
        <>
          <span className="text-accent-text">{closedIssuesDeltaText}</span>
          {openFmt ? ` · ${openFmt} open` : ""}
        </>
      ) : openFmt ? (
        `${closedFmt} · ${openFmt} open`
      ) : (
        `${closedFmt} closed`
      ),
      noteMono: true,
    });
  } else if (app.openIssues !== null) {
    healthMetrics.push({
      key: "open-issues",
      label: "Open issues",
      icon: <CircleAlert aria-hidden className="size-3.5 shrink-0 text-faint" />,
      value: formatCompactCount(app.openIssues) ?? String(app.openIssues),
      note: openIssuesDeltaText ? (
        <span
          className={
            app.openIssuesDelta30d !== null && app.openIssuesDelta30d < 0
              ? "text-accent-text"
              : "text-muted"
          }
        >
          {openIssuesDeltaText}
        </span>
      ) : (
        "Tracked upstream"
      ),
      noteMono: Boolean(openIssuesDeltaText),
    });
  }
  if (app.mergedPrs !== null && app.mergedPrs > 0) {
    healthMetrics.push({
      key: "prs",
      label: "Merged PRs",
      icon: <GitMerge aria-hidden className="size-3.5 shrink-0 text-faint" />,
      value: formatCompactCount(app.mergedPrs) ?? String(app.mergedPrs),
      note: mergedPrsDeltaText ? (
        <span className="text-accent-text">{mergedPrsDeltaText}</span>
      ) : (
        "Upstream PRs"
      ),
      noteMono: Boolean(mergedPrsDeltaText),
    });
  }
  if (forksText) {
    healthMetrics.push({
      key: "forks",
      label: "Forks",
      icon: <GitFork aria-hidden className="size-3.5 shrink-0 text-faint" />,
      value: forksText,
      note: forksDeltaText ? <span className="text-accent-text">{forksDeltaText}</span> : hostLabel,
      noteMono: Boolean(forksDeltaText),
    });
  }

  const activityTabs: ActivityTab[] = [];
  if (app.commitActivity) {
    activityTabs.push({
      id: "commits",
      label: "Commits",
      heading: "Commit activity",
    });
  }
  if (app.historySeries.stars.length >= MIN_TREND_POINTS) {
    activityTabs.push({
      id: "stars",
      label: "Stars",
      heading: "Star history",
      seriesName: "Stars",
      points: app.historySeries.stars,
      delta30d: app.starsGain30d,
      goodDirection: "up",
    });
  }
  if (app.historySeries.forks.length >= MIN_TREND_POINTS) {
    activityTabs.push({
      id: "forks",
      label: "Forks",
      heading: "Forks history",
      seriesName: "Forks",
      points: app.historySeries.forks,
      delta30d: app.forksGain30d,
      goodDirection: "up",
    });
  }
  if (app.historySeries.openIssues.length >= MIN_TREND_POINTS) {
    activityTabs.push({
      id: "openIssues",
      label: "Issues",
      heading: "Open issues",
      seriesName: "Open issues",
      points: app.historySeries.openIssues,
      delta30d: app.openIssuesDelta30d,
      goodDirection: "down",
      extraNote:
        app.closedIssuesGain30d !== null && app.closedIssuesGain30d > 0
          ? `${formatSignedCompactDelta(app.closedIssuesGain30d, "closed / 30d")}`
          : null,
    });
  }
  if (app.historySeries.mergedPrs.length >= MIN_TREND_POINTS) {
    activityTabs.push({
      id: "mergedPrs",
      label: "PRs",
      heading: "Merged PRs",
      seriesName: "Merged PRs",
      points: app.historySeries.mergedPrs,
      delta30d: app.mergedPrsGain30d,
      goodDirection: "up",
    });
  }
  if (app.historySeries.dockerPulls.length >= MIN_TREND_POINTS) {
    activityTabs.push({
      id: "dockerPulls",
      label: "Pulls",
      heading: "Docker pulls",
      seriesName: "Docker pulls",
      points: app.historySeries.dockerPulls,
      delta30d: app.dockerPullGain30d,
      goodDirection: "up",
    });
  }

  const visibleReleases = app.recentReleases.slice(0, 5);
  const cadenceLabel = computeReleaseCadenceLabel(app.recentReleases);
  const languages = buildLanguageBreakdown(app.languages);
  const createdLabel = formatMonthYear(app.repoCreatedAt);
  const repoSizeLabel = formatRepoSizeKb(app.repoSizeKb);
  const hasRepoMeta = Boolean(createdLabel || repoSizeLabel || app.publisherName);
  const hasLanguages = languages.length > 0;
  const hasReleases = visibleReleases.length > 0;
  const hasCodebaseCol = hasLanguages || hasRepoMeta;

  const hasAnyBand =
    healthMetrics.length > 0 || activityTabs.length > 0 || hasReleases || hasCodebaseCol;
  if (!hasAnyBand) return null;

  const allReleasesUrl = resolveAllReleasesUrl(
    app.sourceCodeUrl,
    app.sourceCodeHost,
    app.releaseUrl,
  );

  let latestMarked = false;
  const releaseRows = visibleReleases.map((rel) => {
    let badge: "latest" | "pre" | null = null;
    if (rel.isPrerelease) {
      badge = "pre";
    } else if (!latestMarked) {
      latestMarked = true;
      badge = "latest";
    }
    return {
      ...rel,
      badge,
      age: formatRelativeAge(rel.publishedAt, app.referenceDate),
    };
  });

  const kpiColsClass =
    healthMetrics.length >= 4
      ? "grid-cols-2 sm:grid-cols-4"
      : healthMetrics.length === 3
        ? "grid-cols-2 sm:grid-cols-3"
        : healthMetrics.length === 2
          ? "grid-cols-2"
          : "grid-cols-1";

  const languagesBlock = hasLanguages ? (
    <div>
      <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="inline-flex items-center gap-2 text-sm font-semibold text-fg">
          <Code2 aria-hidden className="size-4 shrink-0 text-faint" />
          Languages
        </h3>
        <span className="tabular font-mono text-xs text-muted">
          {languages[0].name} {languages[0].percent}%
        </span>
      </div>
      <div
        aria-label={`Code languages: ${languages.map((l) => `${l.name} ${l.percent}%`).join(", ")}`}
        className="flex h-[7px] gap-0.5 overflow-hidden rounded-full"
        role="img"
      >
        {languages.map((lang, idx) => (
          <span
            key={lang.name}
            style={{
              width: `${lang.percent}%`,
              backgroundColor: lang.muted
                ? "var(--text-faint)"
                : LANG_COLORS[idx % LANG_COLORS.length],
            }}
          />
        ))}
      </div>
      <div className="mt-2 flex flex-wrap gap-x-3.5 gap-y-1.5 text-xs text-muted">
        {languages.map((lang, idx) => (
          <span className="inline-flex items-center gap-1.5 whitespace-nowrap" key={lang.name}>
            <span
              aria-hidden
              className="size-[7px] shrink-0 rounded-full"
              style={{
                backgroundColor: lang.muted
                  ? "var(--text-faint)"
                  : LANG_COLORS[idx % LANG_COLORS.length],
              }}
            />
            <span>{lang.name}</span>
            <span className="tabular font-mono text-faint">{lang.percent}%</span>
          </span>
        ))}
      </div>
    </div>
  ) : null;

  return (
    <section aria-labelledby="activity-and-releases">
      <SectionHeader
        action={
          allReleasesUrl ? (
            <Button
              external
              href={allReleasesUrl}
              icon={<Tag aria-hidden />}
              size="sm"
              variant="secondary"
            >
              <span>All releases</span>
              <ArrowUpRight aria-hidden className="size-3.5 text-faint" />
            </Button>
          ) : undefined
        }
        id="activity-and-releases"
        title="Activity & releases"
      />

      <div className="divide-y divide-line border-y border-line">
        {healthMetrics.length > 0 ? (
          <div className="py-5">
            <dl className={cx("grid gap-y-4", kpiColsClass)}>
              {healthMetrics.map((metric, idx) => (
                <div
                  className={cx(
                    "min-w-0",
                    idx > 0 && "sm:border-l sm:border-line sm:pl-4",
                    idx % 2 === 1 && "border-l border-line pl-4",
                    idx < healthMetrics.length - 1 && "pr-3",
                  )}
                  key={metric.key}
                >
                  <dt className="inline-flex items-center gap-1.5 text-xs text-muted">
                    {metric.icon}
                    {metric.label}
                  </dt>
                  <dd className="tabular mt-0.5 font-display text-xl font-semibold leading-tight text-fg">
                    {metric.value}
                  </dd>
                  {metric.note ? (
                    <dd
                      className={cx(
                        "mt-0.5 truncate text-[0.75rem] text-faint",
                        metric.noteMono && "tabular font-mono text-[0.6875rem]",
                      )}
                    >
                      {metric.note}
                    </dd>
                  ) : null}
                </div>
              ))}
            </dl>
          </div>
        ) : null}

        {activityTabs.length > 0 ? (
          <ActivityTrendsBand commitActivity={app.commitActivity} tabs={activityTabs} />
        ) : null}

        {hasReleases || hasCodebaseCol ? (
          <div className="py-5">
            {hasReleases ? (
              <div
                className={cx(
                  "grid grid-cols-1 gap-7",
                  hasCodebaseCol && "md:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] md:gap-8",
                )}
              >
                <div className="min-w-0">
                  <div className="mb-2.5 flex flex-wrap items-baseline justify-between gap-2">
                    <h3 className="inline-flex items-center gap-2 text-sm font-semibold text-fg">
                      <Tag aria-hidden className="size-4 shrink-0 text-faint" />
                      Recent releases
                    </h3>
                    {cadenceLabel ? (
                      <span className="tabular font-mono text-xs text-muted">{cadenceLabel}</span>
                    ) : null}
                  </div>
                  <ul className="divide-y divide-line border-t border-line">
                    {releaseRows.map((rel) => {
                      const href = rel.url ?? allReleasesUrl;
                      const rowContent = (
                        <>
                          <span className="inline-flex min-w-0 items-center gap-2">
                            <span className="tabular truncate font-mono text-[0.8125rem] font-semibold">
                              {rel.tag}
                            </span>
                            {rel.badge === "latest" ? (
                              <span className="rounded-full border border-accent-text/40 px-1.5 py-0.5 font-mono text-[0.625rem] leading-none font-semibold tracking-wide text-accent-text uppercase">
                                Latest
                              </span>
                            ) : rel.badge === "pre" ? (
                              <span className="rounded-full border border-line-strong px-1.5 py-0.5 font-mono text-[0.625rem] leading-none font-semibold tracking-wide text-muted uppercase">
                                Pre
                              </span>
                            ) : null}
                          </span>
                          <span className="tabular inline-flex shrink-0 items-center gap-1.5 font-mono text-xs text-faint">
                            {rel.age ?? ""}
                            {href ? <ArrowUpRight aria-hidden className="size-3.5" /> : null}
                          </span>
                        </>
                      );

                      return (
                        <li key={rel.tag}>
                          {href ? (
                            <a
                              className="flex items-center justify-between gap-3 py-2.5 text-fg transition-colors hover:text-accent-text"
                              href={href}
                              rel="noopener noreferrer"
                              target="_blank"
                            >
                              {rowContent}
                            </a>
                          ) : (
                            <div className="flex items-center justify-between gap-3 py-2.5 text-fg">
                              {rowContent}
                            </div>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                </div>

                {hasCodebaseCol ? (
                  <div className="min-w-0">
                    {languagesBlock}
                    {hasRepoMeta ? (
                      <RepoMetadataList
                        className={hasLanguages ? "mt-4" : undefined}
                        createdLabel={createdLabel}
                        publisherName={app.publisherName}
                        repoSizeLabel={repoSizeLabel}
                      />
                    ) : null}
                  </div>
                ) : null}
              </div>
            ) : (
              <div
                className={cx(
                  "grid grid-cols-1 gap-7",
                  hasLanguages &&
                    hasRepoMeta &&
                    "md:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] md:gap-8 md:items-start",
                )}
              >
                {languagesBlock ? <div className="min-w-0">{languagesBlock}</div> : null}
                {hasRepoMeta ? (
                  <div className="min-w-0">
                    <RepoMetadataList
                      createdLabel={createdLabel}
                      publisherName={app.publisherName}
                      repoSizeLabel={repoSizeLabel}
                    />
                  </div>
                ) : null}
              </div>
            )}
          </div>
        ) : null}
      </div>
    </section>
  );
}
