"use client";

import { type FormEvent, useState } from "react";
import { ActionButton } from "@/components/ui/action-button";
import { Button } from "@/components/ui/button";
import { ChoiceGroup, Switch } from "@/components/ui/choices";
import { CodeBlock } from "@/components/ui/code-block";
import { DataTable } from "@/components/ui/data-table";
import { Disclosure } from "@/components/ui/disclosure";
import { EmptyState } from "@/components/ui/empty-state";
import { SplitBar } from "@/components/ui/meter";
import { StatusDot } from "@/components/ui/results";
import { StatusMessage } from "@/components/ui/status-message";
import { cx } from "@/components/ui/styles";
import { TextArea } from "@/components/ui/text-field";
import {
  formatRsyncResult,
  type RsyncDefault,
  type RsyncResult,
  type RsyncRow,
  type RsyncRule,
  testRsyncFilters,
} from "@/lib/rsync-filter-tester/engine";

const PRESETS = {
  onlyMd: {
    label: "Only *.md",
    rules: `+ */
+ *.md
- *`,
    paths: `README.md
docs/
docs/guide.md
docs/image.png
.git/config`,
    unmatched: "include" as RsyncDefault,
  },
  deploy: {
    label: "Web deploy",
    rules: `- .git/
- node_modules/
- *.tmp
+ .env.example
- .env*`,
    paths: `.git/
.git/config
src/app/page.tsx
.env.example
.env.local
cache/session.tmp`,
    unmatched: "include" as RsyncDefault,
  },
  parentTrap: {
    label: "Parent trap",
    rules: `- build/
+ build/release.tar.gz
- *.log`,
    paths: `build/
build/release.tar.gz
build/temp.o
src/main.rs
debug.log`,
    unmatched: "include" as RsyncDefault,
  },
} as const;

type PresetId = keyof typeof PRESETS;

function quoteArg(value: string): string {
  return `'${value.replaceAll("'", "'\\''")}'`;
}

function buildRsyncCommand(
  rules: RsyncRule[],
  unmatched: RsyncDefault,
  dryRun: boolean,
  deleteExtra: boolean,
): string {
  const shortFlags = dryRun ? "-avn" : "-av";
  const parts = [`rsync ${shortFlags}`];
  if (deleteExtra) parts.push("--delete");
  for (const rule of rules) {
    const flag = rule.action === "include" ? "--include" : "--exclude";
    parts.push(`${flag}=${quoteArg(rule.pattern)}`);
  }
  if (unmatched === "exclude") {
    parts.push("--exclude='*'");
  }
  parts.push("src/ dst/");
  return parts.join(" ");
}

export function RsyncFilterTesterClient() {
  const [preset, setPreset] = useState<PresetId | "">("");
  const [rules, setRules] = useState("");
  const [paths, setPaths] = useState("");
  const [dryRun, setDryRun] = useState(true);
  const [unmatched, setUnmatched] = useState<RsyncDefault>("include");
  const [deleteExtra, setDeleteExtra] = useState(false);

  const [shown, setShown] = useState<{
    result: RsyncResult;
    unmatched: RsyncDefault;
    dryRun: boolean;
    deleteExtra: boolean;
  } | null>(null);
  const [stale, setStale] = useState(false);

  const dirty = rules.trim() !== "" || paths.trim() !== "";

  function evaluate(nextRules: string, nextPaths: string, nextUnmatched = unmatched) {
    const result = testRsyncFilters({
      rules: nextRules,
      paths: nextPaths,
      unmatched: nextUnmatched,
    });
    setShown({ result, unmatched: nextUnmatched, dryRun, deleteExtra });
    setStale(false);
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    evaluate(rules, paths, unmatched);
  }

  function applyPreset(value: string | string[]) {
    if (typeof value !== "string" || !(value in PRESETS)) return;
    const key = value as PresetId;
    setPreset(key);
    setRules(PRESETS[key].rules);
    setPaths(PRESETS[key].paths);
    setUnmatched(PRESETS[key].unmatched);
    evaluate(PRESETS[key].rules, PRESETS[key].paths, PRESETS[key].unmatched);
  }

  function reset() {
    setPreset("");
    setRules("");
    setPaths("");
    setShown(null);
    setStale(false);
  }

  return (
    <div className="grid gap-10 border-t border-line pt-7 @3xl:grid-cols-[19.5rem_minmax(0,1fr)] @3xl:gap-10">
      <form
        className="flex min-w-0 flex-col gap-3.5 @3xl:border-r @3xl:border-line @3xl:pr-8"
        noValidate
        onSubmit={handleSubmit}
      >
        <ChoiceGroup
          choices={[
            { value: "onlyMd", label: "Only *.md" },
            { value: "deploy", label: "Web deploy" },
            { value: "parentTrap", label: "Parent trap" },
          ]}
          hideLabel
          label="Starter presets"
          look="chips"
          onChange={applyPreset}
          value={preset}
        />

        <TextArea
          label="Filter rules (first match wins)"
          mono
          onChange={(event) => {
            setPreset("");
            setRules(event.target.value);
            if (shown) setStale(true);
          }}
          placeholder={"+ */\n+ *.md\n- *"}
          rows={6}
          spellCheck={false}
          value={rules}
        />

        <TextArea
          hint="End directories with / so rsync traversal is simulated accurately."
          label="Test paths"
          mono
          onChange={(event) => {
            setPreset("");
            setPaths(event.target.value);
            if (shown) setStale(true);
          }}
          placeholder={"README.md\ndocs/\ndocs/guide.md\ndocs/image.png\n.git/config"}
          rows={6}
          spellCheck={false}
          value={paths}
        />

        <Switch
          checked={dryRun}
          label="Include --dry-run (-n)"
          onChange={(event) => {
            setDryRun(event.target.checked);
            if (shown) setStale(true);
          }}
        />

        <Disclosure title="Unmatched default & --delete">
          <div className="flex flex-col gap-3">
            <ChoiceGroup
              choices={[
                { value: "include", label: "Include (default)" },
                { value: "exclude", label: "Exclude" },
              ]}
              label="Unmatched paths"
              look="segmented"
              onChange={(value) => {
                if (value === "include" || value === "exclude") {
                  setUnmatched(value);
                  if (shown) setStale(true);
                }
              }}
              value={unmatched}
            />
            <Switch
              checked={deleteExtra}
              label="Include --delete"
              onChange={(event) => {
                setDeleteExtra(event.target.checked);
                if (shown) setStale(true);
              }}
            />
          </div>
        </Disclosure>

        <div className="flex items-center gap-2 pt-1">
          <Button className="flex-1" type="submit" variant="primary">
            Test filters
          </Button>
          {dirty || shown ? (
            <Button onClick={reset} size="md" type="button" variant="ghost">
              Reset
            </Button>
          ) : null}
        </div>
      </form>

      <section aria-label="Rsync filter results" className="min-w-0">
        {stale ? (
          <StatusMessage className="mb-4" tone="neutral">
            Rules or paths changed. Click Test filters to update.
          </StatusMessage>
        ) : null}

        {!shown ? (
          <div className="py-6 @3xl:py-12">
            <EmptyState
              action={
                <Button onClick={() => applyPreset("onlyMd")} size="sm" variant="secondary">
                  Try Only *.md sample
                </Button>
              }
              description="Tests first-match-wins + include and - exclude rules, catches blocked parent folders, and outputs a safe rsync --dry-run command."
              title="Paste rsync filter rules and paths to test"
            />
          </div>
        ) : shown.result.status === "invalid" || !shown.result.values ? (
          <StatusMessage tone="danger">{shown.result.issues.join(" ")}</StatusMessage>
        ) : (
          <div className={cx("flex flex-col gap-5 transition-opacity", stale && "opacity-60")}>
            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs text-muted">
                  {shown.result.values.rows.length} paths · {shown.result.values.rules.length} rule
                  {shown.result.values.rules.length === 1 ? "" : "s"}
                </span>
                <ActionButton
                  kind="copy"
                  label="Copy summary"
                  size="sm"
                  text={() => formatRsyncResult(shown.result)}
                  variant="ghost"
                />
              </div>
              <SplitBar
                format={(value) => String(value)}
                label="Transfer split"
                segments={[
                  { label: "Sync", value: shown.result.values.includedCount, tone: "accent" },
                  { label: "Skip", value: shown.result.values.excludedCount, tone: "neutral" },
                  ...(shown.result.values.unvisitedCount > 0
                    ? [
                        {
                          label: "Unvisited (parent excluded)",
                          value: shown.result.values.unvisitedCount,
                          tone: "warning" as const,
                        },
                      ]
                    : []),
                ]}
              />
            </div>

            {shown.result.values.unvisitedCount > 0 ? (
              <StatusMessage tone="warning">
                {shown.result.values.unvisitedCount} path
                {shown.result.values.unvisitedCount === 1 ? " is" : "s are"} inside an excluded
                parent directory and will never be traversed by rsync.
              </StatusMessage>
            ) : null}

            <DataTable
              columns={[
                {
                  key: "path",
                  label: "Path",
                  render: (row: RsyncRow) => (
                    <span
                      className={cx(
                        "font-mono text-xs",
                        row.state === "included" ? "text-fg" : "text-muted",
                      )}
                    >
                      {row.path}
                    </span>
                  ),
                },
                {
                  key: "state",
                  label: "Action",
                  render: (row: RsyncRow) => {
                    if (row.state === "included") return <StatusDot tone="success">Sync</StatusDot>;
                    if (row.state === "unvisited")
                      return <StatusDot tone="warning">Unvisited</StatusDot>;
                    return (
                      <StatusDot muted tone="neutral">
                        Skip
                      </StatusDot>
                    );
                  },
                },
                {
                  key: "matchingRule",
                  label: "First matching rule",
                  render: (row: RsyncRow) => (
                    <div className="flex flex-col gap-0.5">
                      {row.matchingRule ? (
                        <span
                          className={cx(
                            "tabular font-mono text-xs",
                            row.state === "included" ? "text-fg" : "text-muted",
                          )}
                        >
                          L{row.matchingRule.line} ·{" "}
                          {row.matchingRule.action === "include" ? "+" : "-"}{" "}
                          {row.matchingRule.pattern}
                        </span>
                      ) : (
                        <span className="text-xs text-faint">Default</span>
                      )}
                      {row.state === "unvisited" ? (
                        <span className="text-[0.6875rem] text-warning">{row.note}</span>
                      ) : null}
                    </div>
                  ),
                },
              ]}
              label="Evaluated rsync filter paths"
              rowKey="path"
              rows={shown.result.values.rows}
            />

            <CodeBlock
              code={buildRsyncCommand(
                shown.result.values.rules,
                shown.unmatched,
                shown.dryRun,
                shown.deleteExtra,
              )}
              highlight={() => true}
              language="bash"
              title="rsync command"
              wrap
            />
          </div>
        )}
      </section>
    </div>
  );
}
