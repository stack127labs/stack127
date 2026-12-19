"use client";

import { useMemo, useState } from "react";
import { AhrefsCredit } from "@/components/ad-networks/ahrefs-credit";
import { ActionButton } from "@/components/ui/action-button";
import { Button, ButtonRow } from "@/components/ui/button";
import { CodeBlock } from "@/components/ui/code-block";
import { Disclosure } from "@/components/ui/disclosure";
import {
  formatAgentLaunchPrompt,
  formatLaunchListMarkdown,
  formatPlainLaunchList,
} from "@/lib/launch-directories/format";
import { useLaunchList } from "@/lib/launch-directories/launch-list-store";
import type { LaunchDirectoryRecord } from "@/lib/launch-directories/types";
import { LaunchShortlist } from "./launch-shortlist";
import { LaunchTable } from "./launch-table";

/**
 * The visitor's browser-saved Launch List: open submit links, check off
 * applied directories, copy the list, download Markdown, or copy a ready-to-use
 * prompt + list for an AI agent.
 */
export function LaunchListView({ directories }: { directories: readonly LaunchDirectoryRecord[] }) {
  const { saved, applied, clearAll } = useLaunchList();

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

  const [building, setBuilding] = useState(false);
  if (!items.length || building) {
    return (
      <LaunchShortlist
        directories={directories}
        onDone={() => setBuilding(false)}
        onStart={() => setBuilding(true)}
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
          <Button size="sm" onClick={() => setBuilding(true)}>
            Build another list
          </Button>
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

      <LaunchTable label="My Launch List" rows={items} checklist />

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
