"use client";

import { useMemo } from "react";
import { AhrefsCredit } from "@/components/ad-networks/ahrefs-credit";
import { ArrowUpRight, X } from "@/components/icons";
import { ActionButton } from "@/components/ui/action-button";
import { Button, ButtonRow } from "@/components/ui/button";
import { CodeBlock } from "@/components/ui/code-block";
import { type Column, DataTable } from "@/components/ui/data-table";
import { Disclosure } from "@/components/ui/disclosure";
import { EmptyState } from "@/components/ui/empty-state";
import { cx } from "@/components/ui/styles";
import {
  formatAgentLaunchPrompt,
  formatLaunchCost,
  formatLaunchLink,
  formatLaunchListMarkdown,
  formatPlainLaunchList,
  launchApplyUrl,
} from "@/lib/launch-directories/format";
import { LAUNCH_BASE_PATH } from "@/lib/launch-directories/groups";
import { useLaunchList } from "@/lib/launch-directories/launch-list-store";
import type { LaunchDirectoryRecord } from "@/lib/launch-directories/types";

/**
 * The visitor's browser-saved Launch List: open submit links, check off
 * applied directories, copy the list, download Markdown, or copy a ready-to-use
 * prompt + list for an AI agent.
 */
export function LaunchListView({
  directories,
  starterSlugs,
}: {
  directories: readonly LaunchDirectoryRecord[];
  starterSlugs: readonly string[];
}) {
  const { saved, applied, toggleApplied, removeSaved, addMany, clearAll } = useLaunchList();

  const bySlug = useMemo(() => new Map(directories.map((dir) => [dir.slug, dir])), [directories]);
  const items = useMemo(
    () =>
      saved
        .map((slug) => bySlug.get(slug))
        .filter((item): item is LaunchDirectoryRecord => item !== undefined),
    [bySlug, saved],
  );
  const appliedSet = useMemo(() => new Set(applied), [applied]);
  const appliedCount = useMemo(
    () => items.filter((item) => appliedSet.has(item.slug)).length,
    [appliedSet, items],
  );

  const agentPrompt = useMemo(() => formatAgentLaunchPrompt(items), [items]);
  const plainList = useMemo(() => formatPlainLaunchList(items), [items]);

  const columns = useMemo<Column<LaunchDirectoryRecord>[]>(
    () => [
      {
        key: "name",
        label: "Name",
        render: (row) => {
          const done = appliedSet.has(row.slug);
          return (
            <label className="flex cursor-pointer items-center gap-2.5">
              <input
                aria-label={`Mark ${row.name} as applied`}
                checked={done}
                className="size-4 shrink-0 cursor-pointer accent-accent-text"
                onChange={() => toggleApplied(row.slug)}
                type="checkbox"
              />
              <span className={cx("font-medium", done ? "text-muted line-through" : "text-fg")}>
                {row.name}
              </span>
            </label>
          );
        },
      },
      {
        key: "cost",
        label: "Cost",
        render: (row) => {
          const text = formatLaunchCost(row);
          return text ? (
            <span className="whitespace-nowrap">{text}</span>
          ) : (
            <span className="whitespace-nowrap text-faint">Not stated</span>
          );
        },
      },
      {
        key: "link",
        label: "Link",
        hideBelow: "sm",
        render: (row) => {
          const text = formatLaunchLink(row);
          return text ? (
            <span className="whitespace-nowrap">{text}</span>
          ) : (
            <span className="whitespace-nowrap text-faint">Unknown</span>
          );
        },
      },
      {
        key: "domainRating",
        label: "DR",
        type: "number",
        render: (row) =>
          row.domainRating !== null ? (
            <span>{row.domainRating}</span>
          ) : (
            <span className="text-faint">Not yet</span>
          ),
      },
      {
        key: "apply",
        label: "Submit",
        type: "number",
        render: (row) => (
          <a
            className="inline-flex items-center gap-1 font-medium whitespace-nowrap text-accent-text hover:underline hover:underline-offset-3"
            href={launchApplyUrl(row)}
            rel="noopener noreferrer"
            target="_blank"
          >
            Apply
            <ArrowUpRight aria-hidden className="size-3.5" />
          </a>
        ),
      },
      {
        key: "remove",
        label: "",
        type: "number",
        className: "w-10",
        render: (row) => (
          <button
            aria-label={`Remove ${row.name} from My Launch List`}
            className="inline-grid size-7 place-items-center rounded-md text-muted transition-colors hover:bg-surface-2 hover:text-fg focus-visible:outline-2 focus-visible:outline-accent-text"
            onClick={() => removeSaved(row.slug)}
            type="button"
          >
            <X aria-hidden className="size-4" />
          </button>
        ),
      },
    ],
    [appliedSet, removeSaved, toggleApplied],
  );

  if (items.length === 0) {
    return (
      <EmptyState
        action={
          <ButtonRow>
            {starterSlugs.length > 0 ? (
              <Button onClick={() => addMany(starterSlugs)} size="sm" variant="primary">
                Add Free &amp; dofollow starter pack
              </Button>
            ) : null}
            <Button href={LAUNCH_BASE_PATH} size="sm" variant="secondary">
              Browse all directories
            </Button>
          </ButtonRow>
        }
        description="Click Add on any directory from All directories, Collections, or Categories to build your launch checklist here."
        title="Your launch list is empty"
      />
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p aria-live="polite" className="tabular text-[0.8125rem] text-muted">
          {appliedCount} of {items.length} applied · Saved in this browser
        </p>
        <ButtonRow>
          <ActionButton
            kind="copy"
            label="Copy for AI agent"
            size="sm"
            text={agentPrompt}
            variant="primary"
          />
          <ActionButton
            kind="copy"
            label="Copy list"
            size="sm"
            text={plainList}
            variant="secondary"
          />
          <ActionButton
            data={() => formatLaunchListMarkdown(items, appliedSet)}
            filename="launch-list.md"
            kind="download"
            label="Download .md"
            size="sm"
            type="text/markdown;charset=utf-8"
            variant="secondary"
          />
          <Button onClick={clearAll} size="sm" variant="ghost">
            Clear
          </Button>
        </ButtonRow>
      </div>

      <DataTable columns={columns} label="My Launch List" rowKey="slug" rows={items} />

      <AhrefsCredit />

      <Disclosure title="Preview AI agent prompt">
        <CodeBlock
          code={agentPrompt}
          language="text"
          maxHeight="20rem"
          title="launch-agent-prompt.txt"
          wrap
        />
      </Disclosure>
    </div>
  );
}
