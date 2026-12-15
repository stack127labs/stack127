"use client";

import Link from "next/link";
import { type ReactNode, useState } from "react";
import {
  Box,
  Cpu,
  Database,
  Gauge,
  HardDrive,
  Info,
  KeyRound,
  Laptop,
  Network,
  Plus,
  Scale,
  Server,
} from "@/components/icons";
import { Button } from "@/components/ui/button";
import { SectionHeader } from "@/components/ui/page-parts";
import { type BadgeTone, StatusDot } from "@/components/ui/results";
import { cx } from "@/components/ui/styles";
import type { SelfHostAppDetail } from "@/lib/self-host-apps/detail";
import {
  formatArchCompatibilityNote,
  formatAuthMethods,
  formatDockerRegistryInfo,
  formatDockerSummary,
  formatGpuSupport,
  formatImageSizeMb,
  formatRamRangeHyphen,
  formatStorageRange,
  formatSurfacesList,
  isArmArch,
  storageTierIndex,
} from "@/lib/self-host-apps/hosting-helpers";
import { formatDatabaseSummary, formatLicenseFooter } from "@/lib/self-host-apps/search";

const STORAGE_TIERS = ["Tiny", "Low", "Medium", "High"] as const;

function confidenceMeta(level: string | null): { tone: BadgeTone; label: string } | null {
  if (!level) return null;
  const normalized = level.toLowerCase();
  if (normalized === "high") return { tone: "success", label: "High confidence" };
  if (normalized === "medium") return { tone: "accent", label: "Medium confidence" };
  if (normalized === "low") return { tone: "warning", label: "Estimated" };
  return null;
}

type SpecRow = {
  key: string;
  label: string;
  value: ReactNode;
  icon: ReactNode;
  mono?: boolean;
  muted?: boolean;
};

export function SelfHostHostingDetails({ app }: { app: SelfHostAppDetail }) {
  const [basisOpen, setBasisOpen] = useState(false);

  const ramText = formatRamRangeHyphen(app.ramMinMb, app.ramMaxMb);
  const ramConf = confidenceMeta(app.ramConfidence);
  const storageText = formatStorageRange(app.storageMinGb, app.storageMaxGb);
  const tierInfo = storageTierIndex(app.storageProfile, app.storageMinGb);
  const storageConf = confidenceMeta(app.storageConfidence);

  const dbText = formatDatabaseSummary(app.requiresDatabase, app.databaseTypes);
  const dockerText = formatDockerSummary(app.dockerSupport, app.composeSupport);
  const gpuInfo = formatGpuSupport(app.gpuSupport);
  const authText = formatAuthMethods(app.authMethods);
  const surfacesText = formatSurfacesList(app.surfaces);
  const hasLicense = Boolean(
    app.licenseId || app.licenseLabel?.trim() || app.sourceModel !== "unknown",
  );
  const licenseInfo = hasLicense
    ? formatLicenseFooter(app.licenseId, app.licenseLabel, app.sourceModel)
    : null;
  const licenseHref = app.licenseId
    ? `/software-licenses-for-self-hosting#${app.licenseId}`
    : "/software-licenses-for-self-hosting";

  const archNote = formatArchCompatibilityNote(app.dockerArches);
  const imageSizeText = formatImageSizeMb(app.dockerImageSizeMb);
  const registryInfo = formatDockerRegistryInfo(app.dockerRegistry);
  const hasContainerStrip = app.dockerArches.length > 0 || imageSizeText !== null;
  const primaryCategory = app.categories[0] ?? null;
  const primaryCategoryHref = primaryCategory
    ? app.publishedCategorySlugs.includes(primaryCategory.slug)
      ? `/self-host-apps/categories/${primaryCategory.slug}`
      : `/self-host-apps?category=${encodeURIComponent(primaryCategory.slug)}`
    : null;

  const specRows: SpecRow[] = [
    ...(dbText && dbText !== "Not listed" && dbText !== "Unknown"
      ? [
          {
            key: "database",
            label: "Database",
            value: dbText,
            icon: <Database aria-hidden className="size-4 shrink-0 text-faint" />,
          },
        ]
      : []),
    ...(dockerText
      ? [
          {
            key: "docker",
            label: "Docker",
            value: dockerText,
            icon: <Box aria-hidden className="size-4 shrink-0 text-faint" />,
          },
        ]
      : []),
    ...(app.defaultPort
      ? [
          {
            key: "port",
            label: "Default port",
            value: app.defaultPort,
            icon: <Network aria-hidden className="size-4 shrink-0 text-faint" />,
            mono: true,
          },
        ]
      : []),
    ...(gpuInfo
      ? [
          {
            key: "gpu",
            label: "GPU",
            value:
              gpuInfo.tone === "muted" ? (
                gpuInfo.label
              ) : (
                <StatusDot className="justify-end font-medium" tone={gpuInfo.tone}>
                  {gpuInfo.label}
                </StatusDot>
              ),
            icon: <Gauge aria-hidden className="size-4 shrink-0 text-faint" />,
            muted: gpuInfo.tone === "muted",
          },
        ]
      : []),
    ...(authText
      ? [
          {
            key: "auth",
            label: "Login / SSO",
            value: authText,
            icon: <KeyRound aria-hidden className="size-4 shrink-0 text-faint" />,
          },
        ]
      : []),
    ...(surfacesText
      ? [
          {
            key: "surfaces",
            label: "Surfaces",
            value: surfacesText,
            icon: <Laptop aria-hidden className="size-4 shrink-0 text-faint" />,
          },
        ]
      : []),
    ...(licenseInfo
      ? [
          {
            key: "license",
            label: "License",
            value: (
              <Link
                className="inline-flex max-w-full items-center gap-1.5 text-fg transition-colors hover:text-accent-text"
                href={licenseHref}
                prefetch={false}
              >
                <span className="truncate underline decoration-line-strong underline-offset-4 transition-colors hover:decoration-current">
                  {licenseInfo.label}
                </span>
                {licenseInfo.note ? (
                  <span
                    className={cx(
                      "shrink-0 text-xs font-normal",
                      licenseInfo.isWarning ? "text-warning-text" : "text-muted",
                    )}
                  >
                    · {licenseInfo.note}
                  </span>
                ) : null}
              </Link>
            ),
            icon: <Scale aria-hidden className="size-4 shrink-0 text-faint" />,
          },
        ]
      : []),
  ];

  const hasBasis = Boolean(app.ramBasis || app.storageBasis);
  const hasResources = Boolean(ramText || storageText);
  if (!hasResources && specRows.length === 0 && !hasContainerStrip) return null;

  const storageSubLeft =
    app.persistentStorage === true
      ? "Persistent volume"
      : app.persistentStorage === false
        ? "Stateless"
        : "Disk footprint";

  return (
    <section aria-labelledby="self-hosting-details">
      <SectionHeader
        action={
          <>
            {hasBasis ? (
              <Button
                aria-expanded={basisOpen}
                className={basisOpen ? "text-accent-text" : undefined}
                icon={<Info aria-hidden />}
                onClick={() => setBasisOpen((open) => !open)}
                size="sm"
                variant="ghost"
              >
                Estimate basis
              </Button>
            ) : null}
            <Button
              href={`/self-hosted-app-resource-planner?apps=${encodeURIComponent(app.slug)}`}
              icon={<Plus aria-hidden />}
              size="sm"
              variant="secondary"
            >
              Resource Planner
            </Button>
          </>
        }
        id="self-hosting-details"
        title={`Details for self-hosting ${app.name}`}
      />

      <div className="border-y border-line">
        {hasResources || specRows.length > 0 ? (
          <div
            className={cx(
              "grid grid-cols-1",
              hasResources && specRows.length > 0 && "md:grid-cols-2 md:gap-10",
            )}
          >
            {hasResources ? (
              <div className="flex flex-col justify-between divide-y divide-line">
                {ramText ? (
                  <div className="flex flex-col gap-2.5 py-5">
                    <div className="flex items-baseline justify-between gap-3">
                      <span className="inline-flex items-center gap-2 text-sm text-muted">
                        <Server aria-hidden className="size-4 shrink-0 text-faint" />
                        Est. RAM
                      </span>
                      {ramConf ? (
                        <StatusDot className="text-xs" muted tone={ramConf.tone}>
                          {ramConf.label}
                        </StatusDot>
                      ) : null}
                    </div>
                    <p className="tabular font-display text-2xl font-semibold leading-tight text-fg">
                      {ramText}
                    </p>
                    {app.ramCategoryBenchmark ? (
                      <div className="pt-0.5">
                        <div className="mb-1.5 flex items-baseline justify-between gap-2 text-xs">
                          <span className="text-fg">
                            {app.ramCategoryBenchmark.summaryBeforeCategory}
                            {primaryCategoryHref ? (
                              <Link
                                className="underline decoration-line-strong underline-offset-2 transition-colors hover:text-accent-text hover:decoration-current"
                                href={primaryCategoryHref}
                                prefetch={false}
                              >
                                {app.ramCategoryBenchmark.categoryName}
                              </Link>
                            ) : (
                              app.ramCategoryBenchmark.categoryName
                            )}
                            {app.ramCategoryBenchmark.summaryAfterCategory}
                          </span>
                          <span className="tabular shrink-0 font-mono text-faint">
                            {app.ramCategoryBenchmark.medianLabel}
                          </span>
                        </div>
                        <div aria-hidden className="relative h-1.5 rounded-full bg-surface-2">
                          <div
                            className="h-full rounded-full bg-accent-text/70"
                            style={{ width: `${app.ramCategoryBenchmark.positionPercent}%` }}
                          />
                          <span className="absolute inset-y-[-2px] left-1/2 w-px bg-line-strong" />
                          <span
                            className="absolute top-1/2 size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-bg bg-accent-text"
                            style={{ left: `${app.ramCategoryBenchmark.positionPercent}%` }}
                          />
                        </div>
                        <div className="mt-1.5 flex justify-between text-[0.6875rem] text-faint">
                          <span>Lightest</span>
                          <span>Median</span>
                          <span>Heaviest</span>
                        </div>
                      </div>
                    ) : null}
                  </div>
                ) : null}

                {storageText ? (
                  <div className="flex flex-col gap-2.5 py-5">
                    <div className="flex items-baseline justify-between gap-3">
                      <span className="inline-flex items-center gap-2 text-sm text-muted">
                        <HardDrive aria-hidden className="size-4 shrink-0 text-faint" />
                        Est. Storage
                      </span>
                      {tierInfo.label ? (
                        <StatusDot className="text-xs" muted tone={storageConf?.tone ?? "neutral"}>
                          {tierInfo.label === "Depends on data"
                            ? tierInfo.label
                            : `${tierInfo.label} tier`}
                        </StatusDot>
                      ) : null}
                    </div>
                    <p className="tabular font-display text-2xl font-semibold leading-tight text-fg">
                      {storageText}
                    </p>
                    {tierInfo.index !== null ? (
                      <div className="pt-0.5">
                        <div className="mb-1.5 flex items-baseline justify-between gap-2 text-xs">
                          <span className="text-fg">{storageSubLeft}</span>
                          <span className="text-faint">Scales with data</span>
                        </div>
                        <div aria-hidden className="grid grid-cols-4 gap-1">
                          {STORAGE_TIERS.map((tierName, idx) => (
                            <span
                              className={cx(
                                "h-1.5 rounded-full",
                                idx < (tierInfo.index ?? 0)
                                  ? "bg-accent-text/70"
                                  : idx === tierInfo.index
                                    ? "bg-accent-text"
                                    : "bg-surface-2",
                              )}
                              key={tierName}
                            />
                          ))}
                        </div>
                        <div className="mt-1.5 grid grid-cols-4 gap-1 text-[0.6875rem] text-faint">
                          {STORAGE_TIERS.map((tierName, idx) => (
                            <span
                              className={cx(
                                idx === 0
                                  ? "text-left"
                                  : idx === STORAGE_TIERS.length - 1
                                    ? "text-right"
                                    : "text-center",
                                idx === tierInfo.index && "font-medium text-fg",
                              )}
                              key={tierName}
                            >
                              {tierName}
                            </span>
                          ))}
                        </div>
                      </div>
                    ) : (
                      <p className="text-xs text-muted">{storageSubLeft}</p>
                    )}
                  </div>
                ) : null}
              </div>
            ) : null}

            {specRows.length > 0 ? (
              <dl
                className={cx(
                  "flex flex-col justify-between divide-y divide-line",
                  hasResources && "border-t border-line md:border-t-0",
                )}
              >
                {specRows.map((row) => (
                  <div
                    className="flex flex-1 items-center justify-between gap-4 py-3.5 text-sm"
                    key={row.key}
                  >
                    <dt className="inline-flex shrink-0 items-center gap-2.5 text-muted">
                      {row.icon}
                      {row.label}
                    </dt>
                    <dd
                      className={cx(
                        "min-w-0 truncate text-right",
                        row.muted ? "font-normal text-muted" : "font-medium text-fg",
                        row.mono && "tabular font-mono text-[0.8125rem]",
                      )}
                    >
                      {row.value}
                    </dd>
                  </div>
                ))}
              </dl>
            ) : null}
          </div>
        ) : null}

        {hasContainerStrip ? (
          <div
            className={cx(
              "flex flex-wrap items-center justify-between gap-x-6 gap-y-2.5 py-3.5 text-sm",
              (hasResources || specRows.length > 0) && "border-t border-line",
            )}
          >
            <div className="inline-flex flex-wrap items-center gap-2.5">
              <span className="inline-flex items-center gap-2 text-muted">
                <Cpu aria-hidden className="size-4 shrink-0 text-faint" />
                Container image
              </span>
              {app.dockerArches.length > 0 ? (
                <div className="inline-flex flex-wrap items-center gap-1.5">
                  {app.dockerArches.map((arch) => {
                    const arm = isArmArch(arch);
                    return (
                      <span
                        className={cx(
                          "inline-flex items-center gap-1.5 rounded-[5px] border px-2 py-1 font-mono text-[0.6875rem] leading-none",
                          arm ? "border-accent-text/40 text-accent-text" : "border-line text-fg",
                        )}
                        key={arch}
                      >
                        {arm ? (
                          <span aria-hidden className="size-1.5 rounded-full bg-accent-text" />
                        ) : null}
                        {arch}
                      </span>
                    );
                  })}
                </div>
              ) : null}
            </div>

            {archNote || imageSizeText || registryInfo ? (
              <div className="inline-flex flex-wrap items-center gap-3 text-[0.8125rem] text-muted">
                {archNote ? <span>{archNote}</span> : null}
                {archNote && (imageSizeText || registryInfo) ? (
                  <span aria-hidden className="text-line-strong">
                    |
                  </span>
                ) : null}
                {imageSizeText || registryInfo ? (
                  <span className="tabular inline-flex items-center gap-1.5 font-mono">
                    {imageSizeText ? (
                      <strong className="font-semibold text-fg">{imageSizeText}</strong>
                    ) : null}
                    {imageSizeText && registryInfo ? <span aria-hidden>·</span> : null}
                    {registryInfo ? (
                      <span className="inline-flex items-center gap-1">
                        <span>{registryInfo.label}</span>
                        <span className="group/tip relative inline-flex items-center">
                          <button
                            aria-describedby="docker-registry-tooltip"
                            aria-label={`What is ${registryInfo.label}?`}
                            className="inline-flex size-4 cursor-help items-center justify-center rounded-full text-faint transition-colors hover:text-fg focus-visible:text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-text"
                            type="button"
                          >
                            <Info aria-hidden className="size-3.5" />
                          </button>
                          <span
                            className="pointer-events-none absolute right-0 bottom-full z-20 mb-2 w-64 rounded-md border border-line-strong bg-surface px-3 py-2 text-left font-sans text-xs leading-relaxed font-normal text-fg opacity-0 shadow-lg transition-opacity group-focus-within/tip:pointer-events-auto group-focus-within/tip:opacity-100 group-hover/tip:pointer-events-auto group-hover/tip:opacity-100"
                            id="docker-registry-tooltip"
                            role="tooltip"
                          >
                            {registryInfo.description}
                          </span>
                        </span>
                      </span>
                    ) : null}
                  </span>
                ) : null}
              </div>
            ) : null}
          </div>
        ) : null}

        {hasBasis && basisOpen ? (
          <div className="grid grid-cols-1 gap-4 border-t border-line py-4 text-[0.8125rem] text-muted md:grid-cols-2 md:gap-10">
            {app.ramBasis ? (
              <div>
                <p className="mb-1 font-mono text-[0.6875rem] tracking-wider text-faint uppercase">
                  RAM basis
                </p>
                <p className="leading-relaxed">{app.ramBasis}</p>
              </div>
            ) : null}
            {app.storageBasis ? (
              <div>
                <p className="mb-1 font-mono text-[0.6875rem] tracking-wider text-faint uppercase">
                  Storage basis
                </p>
                <p className="leading-relaxed">{app.storageBasis}</p>
              </div>
            ) : null}
          </div>
        ) : null}
      </div>
    </section>
  );
}
