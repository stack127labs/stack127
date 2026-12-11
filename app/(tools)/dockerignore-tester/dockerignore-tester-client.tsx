"use client";

import { type FormEvent, useState } from "react";
import { ActionButton } from "@/components/ui/action-button";
import { Button } from "@/components/ui/button";
import { ChoiceGroup } from "@/components/ui/choices";
import { DataTable } from "@/components/ui/data-table";
import { Disclosure } from "@/components/ui/disclosure";
import { EmptyState } from "@/components/ui/empty-state";
import { SplitBar } from "@/components/ui/meter";
import { StatusDot } from "@/components/ui/results";
import { StatusMessage } from "@/components/ui/status-message";
import { cx } from "@/components/ui/styles";
import { Tabs } from "@/components/ui/tabs";
import { TextArea } from "@/components/ui/text-field";
import {
  buildDockerignoreCopySummary,
  type DockerignoreRow,
  type DockerignoreSourceMode,
  type DockerignoreValidResult,
  evaluateDockerignore,
} from "@/lib/dockerignore/evaluate";
import type { DockerignoreIssue } from "@/lib/dockerignore/parser";

const PRESETS = {
  nextjs: {
    label: "Next.js",
    rules: `node_modules
.next
*.log
.git
!README.md`,
    paths: `src/app/page.tsx
node_modules/react/index.js
.env.local
.git/HEAD
README.md`,
  },
  python: {
    label: "Python",
    rules: `__pycache__
**/*.py[cod]
.venv
.git
.env*
!.env.example`,
    paths: `pyproject.toml
app/main.py
app/__pycache__/main.cpython-312.pyc
.venv/bin/python
.env
.env.example
Dockerfile`,
  },
  go: {
    label: "Go",
    rules: `.git
bin
**/*.test
*.out
.env*
!.env.example`,
    paths: `go.mod
cmd/server/main.go
internal/handler_test.go
bin/server
.git/config
.env.production
.env.example`,
  },
} as const;

type PresetId = keyof typeof PRESETS;

function isSensitivePath(normalizedPath: string): boolean {
  const lower = normalizedPath.toLowerCase();
  const base = lower.split("/").at(-1) ?? lower;
  if (base === ".env.example" || base === ".env.sample" || base === ".env.template") return false;
  if (base === ".env" || base.startsWith(".env.")) return true;
  if (lower === ".git" || lower.startsWith(".git/")) return true;
  if (base.endsWith(".pem") || base.endsWith(".key") || base === "id_rsa" || base === "id_ed25519")
    return true;
  return false;
}

function renderPathTable(rows: DockerignoreRow[]) {
  if (rows.length === 0) {
    return (
      <EmptyState description="No tested paths match this filter." title="No matching paths" />
    );
  }
  return (
    <DataTable
      columns={[
        {
          key: "normalizedPath",
          label: "Path",
          render: (row: DockerignoreRow) => (
            <div className="flex flex-col gap-0.5">
              <span className={cx("font-mono text-xs", row.ignored ? "text-muted" : "text-fg")}>
                {row.normalizedPath}
              </span>
              {row.builderControlFile && row.ignored ? (
                <span className="text-[0.6875rem] text-faint">
                  Builder still reads control file; skipped by COPY
                </span>
              ) : null}
            </div>
          ),
        },
        {
          key: "verdict",
          label: "Result",
          render: (row: DockerignoreRow) => {
            if (row.ignored) {
              return (
                <StatusDot muted tone="neutral">
                  Ignored
                </StatusDot>
              );
            }
            if (isSensitivePath(row.normalizedPath)) {
              return <StatusDot tone="danger">Sent · secret</StatusDot>;
            }
            return <StatusDot tone="success">Sent</StatusDot>;
          },
        },
        {
          key: "decidingRule",
          label: "Winning rule",
          render: (row: DockerignoreRow) =>
            row.decidingLine !== null && row.decidingRule !== null ? (
              <span
                className={cx("tabular font-mono text-xs", row.ignored ? "text-muted" : "text-fg")}
              >
                L{row.decidingLine} · {row.decidingRule}
              </span>
            ) : (
              <span className="text-xs text-faint">No rule matched</span>
            ),
        },
      ]}
      label="Evaluated .dockerignore paths"
      rowKey={(row: DockerignoreRow) => `${row.sourceLine}-${row.normalizedPath}`}
      rows={rows}
    />
  );
}

export function DockerignoreTesterClient() {
  const [preset, setPreset] = useState<PresetId | "">("");
  const [rules, setRules] = useState("");
  const [paths, setPaths] = useState("");
  const [sourceMode, setSourceMode] = useState<DockerignoreSourceMode>("root");
  const [shown, setShown] = useState<DockerignoreValidResult | DockerignoreIssue | null>(null);
  const [stale, setStale] = useState(false);

  const dirty = rules.trim() !== "" || paths.trim() !== "";

  function evaluate(nextRules: string, nextPaths: string, nextMode: DockerignoreSourceMode) {
    setShown(evaluateDockerignore({ rules: nextRules, paths: nextPaths, sourceMode: nextMode }));
    setStale(false);
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    evaluate(rules, paths, sourceMode);
  }

  function applyPreset(value: string | string[]) {
    if (typeof value !== "string" || !(value in PRESETS)) return;
    const key = value as PresetId;
    setPreset(key);
    setRules(PRESETS[key].rules);
    setPaths(PRESETS[key].paths);
    evaluate(PRESETS[key].rules, PRESETS[key].paths, sourceMode);
  }

  function reset() {
    setPreset("");
    setRules("");
    setPaths("");
    setShown(null);
    setStale(false);
  }

  const rulesError =
    shown?.status === "invalid" && shown.field === "rules"
      ? `${shown.sourceLine ? `Line ${shown.sourceLine}: ` : ""}${shown.message}`
      : undefined;
  const pathsError =
    shown?.status === "invalid" && shown.field === "paths"
      ? `${shown.sourceLine ? `Line ${shown.sourceLine}: ` : ""}${shown.message}`
      : undefined;

  const leakedSecrets =
    shown?.status === "valid"
      ? shown.rows.filter((row) => !row.ignored && isSensitivePath(row.normalizedPath))
      : [];

  return (
    <div className="grid gap-10 border-t border-line pt-7 @3xl:grid-cols-[20rem_minmax(0,1fr)] @3xl:gap-10">
      <form
        className="flex min-w-0 flex-col gap-3.5 @3xl:border-r @3xl:border-line @3xl:pr-8"
        noValidate
        onSubmit={handleSubmit}
      >
        <ChoiceGroup
          choices={[
            { value: "nextjs", label: "Next.js" },
            { value: "python", label: "Python" },
            { value: "go", label: "Go" },
          ]}
          hideLabel
          label="Stack presets"
          look="chips"
          onChange={applyPreset}
          value={preset}
        />

        <TextArea
          error={rulesError}
          label=".dockerignore rules"
          mono
          onChange={(event) => {
            setPreset("");
            setRules(event.target.value);
            if (shown) setStale(true);
          }}
          placeholder={"node_modules\n.next\n*.log\n.git\n!README.md"}
          rows={7}
          spellCheck={false}
          value={rules}
        />

        <TextArea
          error={pathsError}
          hint="One relative build-context path per line"
          label="Paths to test"
          mono
          onChange={(event) => {
            setPreset("");
            setPaths(event.target.value);
            if (shown) setStale(true);
          }}
          placeholder={"src/app/page.tsx\nnode_modules/react/index.js\n.env.local\n.git/HEAD"}
          rows={6}
          spellCheck={false}
          value={paths}
        />

        <Disclosure title="BuildKit ignore file mode">
          <ChoiceGroup
            choices={[
              { value: "root", label: "Root .dockerignore" },
              { value: "dockerfile-specific", label: "Dockerfile-specific" },
            ]}
            hideLabel
            label="Effective ignore file"
            look="segmented"
            onChange={(value) => {
              if (value === "root" || value === "dockerfile-specific") {
                setSourceMode(value);
                if (shown) setStale(true);
              }
            }}
            value={sourceMode}
          />
        </Disclosure>

        <div className="flex items-center gap-2 pt-1">
          <Button className="flex-1" type="submit" variant="primary">
            Test rules
          </Button>
          {dirty || shown ? (
            <Button onClick={reset} size="md" type="button" variant="ghost">
              Reset
            </Button>
          ) : null}
        </div>
      </form>

      <section aria-label="Dockerignore evaluation results" className="min-w-0">
        {stale ? (
          <StatusMessage className="mb-4" tone="neutral">
            Rules or paths changed. Click Test rules to update.
          </StatusMessage>
        ) : null}

        {!shown ? (
          <div className="py-6 @3xl:py-12">
            <EmptyState
              action={
                <Button onClick={() => applyPreset("nextjs")} size="sm" variant="secondary">
                  Try Next.js sample
                </Button>
              }
              description="Traces Moby patternmatcher rules top to bottom, highlights winning line numbers, and flags leaked .env or .git paths."
              title="Paste .dockerignore rules and paths to test"
            />
          </div>
        ) : shown.status === "invalid" ? (
          <StatusMessage tone="danger">
            {shown.sourceLine ? `Line ${shown.sourceLine}: ` : ""}
            {shown.message}
          </StatusMessage>
        ) : (
          <div className={cx("flex flex-col gap-5 transition-opacity", stale && "opacity-60")}>
            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs text-muted">
                  {shown.counts.total} paths evaluated · Moby {shown.version}
                </span>
                <ActionButton
                  kind="copy"
                  label="Copy TSV"
                  size="sm"
                  text={() => buildDockerignoreCopySummary(shown)}
                  variant="ghost"
                />
              </div>
              <SplitBar
                format={(value) => String(value)}
                label="Build context split"
                segments={[
                  { label: "Sent to build", value: shown.counts.included, tone: "accent" },
                  { label: "Ignored", value: shown.counts.excluded, tone: "neutral" },
                ]}
              />
            </div>

            {leakedSecrets.length > 0 ? (
              <StatusMessage tone="danger">
                Sensitive path{leakedSecrets.length === 1 ? "" : "s"} sent to build context:{" "}
                <span className="font-mono">
                  {leakedSecrets.map((row) => row.normalizedPath).join(", ")}
                </span>
                . Add an ignore pattern such as <span className="font-mono">.env*</span> before
                building.
              </StatusMessage>
            ) : null}

            <Tabs
              items={[
                {
                  id: "all",
                  label: `All (${shown.counts.total})`,
                  content: renderPathTable(shown.rows),
                },
                {
                  id: "sent",
                  label: `Sent (${shown.counts.included})`,
                  content: renderPathTable(shown.rows.filter((row) => !row.ignored)),
                },
                {
                  id: "ignored",
                  label: `Ignored (${shown.counts.excluded})`,
                  content: renderPathTable(shown.rows.filter((row) => row.ignored)),
                },
              ]}
              label="Dockerignore result filter"
            />
          </div>
        )}
      </section>
    </div>
  );
}
