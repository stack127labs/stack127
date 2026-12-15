"use client";

import { useEffect, useState } from "react";
import { ArrowUpRight, Check, Copy } from "@/components/icons";
import { cx, focusRing } from "@/components/ui/styles";
import {
  formatCompactCount,
  type SelfHostCatalogVersion,
} from "@/lib/self-host-apps/activity-helpers";
import type { SelfHostInstallOption } from "@/lib/self-host-apps/detail";
import { formatDockerPullCommand } from "@/lib/self-host-apps/hosting-helpers";

const METHOD_TO_CATALOG_SOURCE: Readonly<Record<string, string>> = {
  truenas_scale: "truenas_apps",
  umbrel: "umbrel_apps",
  casaos: "casaos_apps",
  yunohost: "yunohost_apps",
};

function DockerPullCopy({ image }: { image: string }) {
  const [copied, setCopied] = useState(false);
  const command = formatDockerPullCommand(image);

  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 1800);
    return () => clearTimeout(timer);
  }, [copied]);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(command);
      setCopied(true);
    } catch {
      // Ignore clipboard failures in restricted contexts.
    }
  }

  return (
    <div className="mt-5 border-t border-line pt-4">
      <h3 className="mb-2 font-mono text-xs font-semibold tracking-wider text-muted uppercase">
        Docker pull
      </h3>
      <div className="flex items-center gap-1.5 rounded-md border border-line bg-surface p-1.5 pl-2.5">
        <code className="min-w-0 flex-1 overflow-x-auto font-mono text-xs whitespace-nowrap text-fg">
          {command}
        </code>
        <button
          aria-label={`Copy ${command}`}
          className={cx(
            "inline-flex h-6.5 shrink-0 cursor-pointer items-center gap-1 rounded px-2 text-xs font-medium transition-colors",
            focusRing,
            copied ? "bg-accent text-accent-contrast" : "bg-surface-2 text-fg hover:brightness-95",
          )}
          onClick={handleCopy}
          title={command}
          type="button"
        >
          {copied ? (
            <Check aria-hidden className="size-3" />
          ) : (
            <Copy aria-hidden className="size-3" />
          )}
          <span>{copied ? "Copied" : "Copy"}</span>
        </button>
      </div>
    </div>
  );
}

export function SelfHostInstallSidebar({
  options,
  dockerImage,
  dockerPullCount,
  unraidDownloads,
  catalogVersions = [],
  className,
}: {
  options: SelfHostInstallOption[];
  dockerImage: string | null;
  dockerPullCount?: number | null;
  unraidDownloads?: number | null;
  catalogVersions?: SelfHostCatalogVersion[];
  className?: string;
}) {
  if (options.length === 0 && !dockerImage) return null;

  const dockerPullsLabel =
    dockerPullCount !== null && dockerPullCount !== undefined && dockerPullCount > 0
      ? formatCompactCount(dockerPullCount)
      : null;
  const unraidDownloadsLabel =
    dockerPullsLabel === null &&
    unraidDownloads !== null &&
    unraidDownloads !== undefined &&
    unraidDownloads > 0
      ? formatCompactCount(unraidDownloads)
      : null;
  const versionBySource = new Map(catalogVersions.map((entry) => [entry.source, entry]));

  return (
    <nav aria-label="Install using" className={cx("min-w-0", className)}>
      {options.length > 0 ? (
        <>
          <h2 className="mb-2 font-mono text-xs font-semibold tracking-wider text-muted uppercase">
            Install using
          </h2>
          <ul className="divide-y divide-line border-y border-line">
            {options.map((option) => {
              const catalogSource = METHOD_TO_CATALOG_SOURCE[option.method];
              const storePkg = catalogSource ? (versionBySource.get(catalogSource) ?? null) : null;
              const showDockerPulls = option.method === "docker" && dockerPullsLabel !== null;
              const showUnraidDownloads =
                option.method === "unraid" && unraidDownloadsLabel !== null;

              return (
                <li key={`${option.method}-${option.url}`}>
                  <a
                    className={cx(
                      "group flex items-center justify-between gap-2.5 py-2.5 text-[0.9375rem] text-fg transition-colors hover:text-accent-text",
                      focusRing,
                    )}
                    href={option.url}
                    rel="noopener noreferrer"
                    target="_blank"
                  >
                    <span className="flex min-w-0 items-center gap-2.5">
                      <span
                        aria-hidden
                        className="grid size-6 shrink-0 place-items-center overflow-hidden rounded-[5px] border border-line bg-logo-tile"
                      >
                        <img
                          alt=""
                          className="size-4 object-contain"
                          decoding="async"
                          height={16}
                          loading="lazy"
                          src={option.iconSrc}
                          width={16}
                        />
                      </span>
                      <span className="min-w-0">
                        <span className="block truncate leading-snug">{option.label}</span>
                        {showDockerPulls ? (
                          <span className="tabular mt-0.5 block font-mono text-[0.6875rem] leading-tight text-muted">
                            {dockerPullsLabel} pulls
                          </span>
                        ) : showUnraidDownloads ? (
                          <span className="tabular mt-0.5 block font-mono text-[0.6875rem] leading-tight text-muted">
                            {unraidDownloadsLabel} downloads
                          </span>
                        ) : storePkg ? (
                          <span className="mt-0.5 inline-flex items-center gap-1.5 text-[0.6875rem] leading-tight text-muted">
                            <span className="tabular font-mono">v{storePkg.version}</span>
                            <span aria-hidden>·</span>
                            <span
                              aria-hidden
                              className={cx(
                                "size-1.5 shrink-0 rounded-full",
                                storePkg.behindUpstream ? "bg-warning" : "bg-success",
                              )}
                            />
                            <span className={storePkg.behindUpstream ? "text-warning" : undefined}>
                              {storePkg.behindUpstream ? "Behind" : "Current"}
                            </span>
                          </span>
                        ) : null}
                      </span>
                    </span>
                    <ArrowUpRight
                      aria-hidden
                      className="size-4 shrink-0 text-faint transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-accent-text"
                    />
                  </a>
                </li>
              );
            })}
          </ul>
        </>
      ) : null}

      {dockerImage ? <DockerPullCopy image={dockerImage} /> : null}
    </nav>
  );
}
