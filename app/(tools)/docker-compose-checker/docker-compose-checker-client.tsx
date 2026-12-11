"use client";

import { type FormEvent, useState } from "react";
import { Button } from "@/components/ui/button";
import { CodeBlock } from "@/components/ui/code-block";
import { DataTable } from "@/components/ui/data-table";
import { Disclosure } from "@/components/ui/disclosure";
import { EmptyState } from "@/components/ui/empty-state";
import { DetailList, Stats, StatusDot } from "@/components/ui/results";
import { StatusMessage } from "@/components/ui/status-message";
import { cx } from "@/components/ui/styles";
import { Tabs } from "@/components/ui/tabs";
import { TextArea } from "@/components/ui/text-field";
import { buildCopyReport, checkCompose } from "@/lib/docker-compose-checker/engine";
import type {
  Diagnostic,
  DiagnosticSeverity,
  EngineResult,
} from "@/lib/docker-compose-checker/types";

const SAMPLE_YAML = `services:
  web:
    image: nginx:latest
    ports:
      - "8080:80"
    volumes:
      - app_data:/usr/share/nginx/html
    depends_on:
      - api
    networks:
      - backend

  api:
    image: node:22-alpine
    restart: unless-stopped
    environment:
      DATABASE_URL: \${DATABASE_URL:?Database URL is required}
    ports:
      - "8080:3000"
    networks:
      - backend

networks:
  backend:
    driver: bridge
`;

type FindingRow = Diagnostic & { _rowId: string };

function severityTone(severity: DiagnosticSeverity) {
  if (severity === "Error") return "danger" as const;
  if (severity === "Warning") return "warning" as const;
  if (severity === "Advisory") return "accent" as const;
  return "neutral" as const;
}

function serviceFromPath(path: string | null): string {
  if (!path) return "—";
  const match = path.match(/^services\.([^.[\]]+)/);
  return match ? match[1] : path.split(".")[0] || "—";
}

export function DockerComposeCheckerClient() {
  const [composeYaml, setComposeYaml] = useState("");
  const [envText, setEnvText] = useState("");
  const [shown, setShown] = useState<EngineResult | null>(null);
  const [stale, setStale] = useState(false);

  const dirty = composeYaml.trim() !== "" || envText.trim() !== "";

  function runCheck(yaml: string, env: string) {
    setShown(checkCompose(yaml, env));
    setStale(false);
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    runCheck(composeYaml, envText);
  }

  function loadSample() {
    setComposeYaml(SAMPLE_YAML);
    setEnvText("");
    runCheck(SAMPLE_YAML, "");
  }

  function reset() {
    setComposeYaml("");
    setEnvText("");
    setShown(null);
    setStale(false);
  }

  const errorCount = shown
    ? (shown.counts?.errors ?? shown.findings.filter((f) => f.severity === "Error").length)
    : 0;
  const warningCount = shown
    ? (shown.counts?.warnings ?? shown.findings.filter((f) => f.severity === "Warning").length)
    : 0;
  const advisoryCount = shown
    ? (shown.counts?.advisories ?? shown.findings.filter((f) => f.severity === "Advisory").length)
    : 0;
  const serviceCount = shown?.counts?.services ?? 0;
  const findingRows: FindingRow[] = shown
    ? shown.findings.map((finding, index) => ({ ...finding, _rowId: `${finding.code}-${index}` }))
    : [];

  return (
    <div className="grid gap-10 border-t border-line pt-7 @3xl:grid-cols-[20.5rem_minmax(0,1fr)] @3xl:gap-10">
      <form
        className="flex min-w-0 flex-col gap-3.5 @3xl:border-r @3xl:border-line @3xl:pr-8"
        noValidate
        onSubmit={handleSubmit}
      >
        <div className="flex items-center justify-between gap-2">
          <span className="text-[0.8125rem] font-medium text-fg">compose.yaml</span>
          <button
            className="cursor-pointer text-xs text-muted underline decoration-line-strong underline-offset-2 hover:text-fg"
            onClick={loadSample}
            type="button"
          >
            Load sample
          </button>
        </div>

        <TextArea
          hideLabel
          label="compose.yaml"
          mono
          onChange={(event) => {
            setComposeYaml(event.target.value);
            if (shown) setStale(true);
          }}
          placeholder={
            'services:\n  web:\n    image: nginx:1.27-alpine\n    ports:\n      - "127.0.0.1:8080:80"'
          }
          rows={13}
          spellCheck={false}
          value={composeYaml}
        />

        <Disclosure title=".env variables (optional)">
          <TextArea
            hint="One KEY=value per line for ${VAR} resolution."
            label=".env values"
            mono
            onChange={(event) => {
              setEnvText(event.target.value);
              if (shown) setStale(true);
            }}
            placeholder={"DATABASE_URL=postgres://app@db/prod"}
            rows={4}
            spellCheck={false}
            value={envText}
          />
        </Disclosure>

        <div className="flex items-center gap-2 pt-1">
          <Button className="flex-1" type="submit" variant="primary">
            Check
          </Button>
          {dirty || shown ? (
            <Button onClick={reset} size="md" type="button" variant="ghost">
              Reset
            </Button>
          ) : null}
        </div>
      </form>

      <section aria-label="Compose validation results" className="min-w-0">
        {stale ? (
          <StatusMessage className="mb-4" tone="neutral">
            YAML changed. Click Check to re-run.
          </StatusMessage>
        ) : null}

        {!shown ? (
          <div className="py-6 @3xl:py-12">
            <EmptyState
              action={
                <Button onClick={loadSample} size="sm" variant="secondary">
                  Load sample compose.yaml
                </Button>
              }
              description="Runs locally in your browser. Checks YAML syntax, .env interpolation, port collisions, missing volumes or networks, and static advisories."
              title="Paste a compose.yaml file to check"
            />
          </div>
        ) : (
          <div className={cx("flex flex-col gap-5 transition-opacity", stale && "opacity-60")}>
            <Stats
              items={[
                {
                  label: "Errors",
                  value: (
                    <span className={errorCount > 0 ? "text-danger" : "text-success"}>
                      {errorCount}
                    </span>
                  ),
                },
                {
                  label: "Warnings",
                  value: (
                    <span className={warningCount > 0 ? "text-warning" : "text-fg"}>
                      {warningCount}
                    </span>
                  ),
                },
                {
                  label: "Advisories",
                  value: (
                    <span className={advisoryCount > 0 ? "text-accent-text" : "text-fg"}>
                      {advisoryCount}
                    </span>
                  ),
                },
                {
                  label: "Services",
                  value: serviceCount,
                },
              ]}
            />

            {shown.completeness?.status === "incomplete" &&
            shown.completeness.reasons.length > 0 ? (
              <StatusMessage tone="warning">
                {shown.lead}: {shown.completeness.reasons.join(" ")}
              </StatusMessage>
            ) : null}

            <Tabs
              items={[
                {
                  id: "findings",
                  label: `Findings (${shown.findings.length})`,
                  content:
                    shown.findings.length > 0 ? (
                      <DataTable
                        columns={[
                          {
                            key: "line",
                            label: "Line",
                            render: (row: Diagnostic) => (
                              <span className="tabular font-mono text-xs text-muted">
                                {row.line !== null ? `L${row.line}` : "—"}
                              </span>
                            ),
                          },
                          {
                            key: "severity",
                            label: "Severity",
                            render: (row: Diagnostic) => (
                              <StatusDot tone={severityTone(row.severity)}>
                                {row.severity}
                              </StatusDot>
                            ),
                          },
                          {
                            key: "path",
                            label: "Service",
                            render: (row: Diagnostic) => (
                              <span className="font-mono text-xs text-fg">
                                {serviceFromPath(row.path)}
                              </span>
                            ),
                          },
                          {
                            key: "message",
                            label: "Issue",
                            render: (row: Diagnostic) => (
                              <div className="flex flex-col gap-0.5">
                                <span className="text-sm text-fg">{row.message}</span>
                                <span className="text-xs text-muted">
                                  {row.fix}{" "}
                                  <span className="font-mono text-[0.6875rem] text-faint">
                                    ({row.code})
                                  </span>
                                </span>
                              </div>
                            ),
                          },
                        ]}
                        label="Docker Compose findings"
                        rowKey="_rowId"
                        rows={findingRows}
                      />
                    ) : (
                      <EmptyState
                        description="No YAML syntax errors, model conflicts, or static advisories found."
                        title="No blocking static issues"
                      />
                    ),
                },
                {
                  id: "services",
                  label: `Services (${serviceCount})`,
                  content:
                    shown.status === "parsed" ? (
                      <DetailList
                        items={[
                          {
                            label: "Services",
                            value: shown.summary.services.join(", ") || "None",
                          },
                          {
                            label: "Published ports",
                            value: shown.summary.publishedPortKeys.join(", ") || "None",
                          },
                          {
                            label: "Named volumes",
                            value: shown.summary.resources.volumes.join(", ") || "None",
                          },
                          {
                            label: "Networks",
                            value: shown.summary.resources.networks.join(", ") || "Default only",
                          },
                          {
                            label: "Secrets & configs",
                            value: `${shown.summary.resources.secrets.length} secrets · ${shown.summary.resources.configs.length} configs`,
                          },
                          {
                            label: "Profiles",
                            value: shown.summary.profiles.join(", ") || "None",
                          },
                          {
                            label: "Dependency edges",
                            value: String(shown.summary.dependencyEdges),
                          },
                          {
                            label: "Interpolation tokens",
                            value: `${shown.counts.interpolationTokens} total (${shown.summary.interpolationStates["required-missing"] ?? 0} missing required, ${shown.summary.interpolationStates.unresolved ?? 0} unresolved)`,
                          },
                        ]}
                      />
                    ) : (
                      <EmptyState
                        description="Fix YAML syntax or input errors to inspect the service inventory."
                        title="Service inventory unavailable"
                      />
                    ),
                },
                {
                  id: "export",
                  label: "Export JSON",
                  content:
                    shown.status === "parsed" ? (
                      <CodeBlock
                        code={buildCopyReport(shown)}
                        language="json"
                        maxHeight="22rem"
                        title="compose-check-report.json"
                      />
                    ) : (
                      <EmptyState
                        description="JSON export is available once the YAML document parses cleanly."
                        title="Nothing to export yet"
                      />
                    ),
                },
              ]}
              label="Docker Compose checker views"
            />
          </div>
        )}
      </section>
    </div>
  );
}
