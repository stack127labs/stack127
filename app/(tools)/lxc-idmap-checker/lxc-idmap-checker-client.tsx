"use client";

import { type FormEvent, useState } from "react";
import { ActionButton } from "@/components/ui/action-button";
import { Button } from "@/components/ui/button";
import { ChoiceGroup } from "@/components/ui/choices";
import { CodeBlock } from "@/components/ui/code-block";
import { DataTable } from "@/components/ui/data-table";
import { Disclosure } from "@/components/ui/disclosure";
import { EmptyState } from "@/components/ui/empty-state";
import { NumberField } from "@/components/ui/number-field";
import { StatusDot } from "@/components/ui/results";
import { Select } from "@/components/ui/select";
import { StatusMessage } from "@/components/ui/status-message";
import { cx } from "@/components/ui/styles";
import { Tabs } from "@/components/ui/tabs";
import { TextArea, TextField } from "@/components/ui/text-field";
import {
  checkLxcIdmap,
  formatLxcReport,
  type LxcQueryType,
  type LxcRange,
  type LxcResult,
} from "@/lib/lxc-idmap-checker/engine";

type PassthroughRow = {
  id: number;
  kind: "both" | "u" | "g";
  containerId: string;
  hostId: string;
};

type GeneratedConfig = {
  error: string | null;
  uidMap: string;
  gidMap: string;
  uidGrants: string;
  gidGrants: string;
  passthroughKeys: Set<string>;
};

type ShownState = {
  error: string | null;
  result: LxcResult | null;
  lxcConf: string;
  subuid: string;
  subgid: string;
  ctid: string;
  baseOffset: number;
  passthroughKeys: Set<string>;
};

function parseStrictNonNegInt(raw: string): number | null {
  const trimmed = raw.trim();
  if (!/^\d+$/.test(trimmed)) return null;
  const num = Number(trimmed);
  if (!Number.isSafeInteger(num) || num < 0 || num > 4_294_967_294) return null;
  return num;
}

function buildMapForAxis(
  axis: "u" | "g",
  baseOffset: number,
  totalIds: number,
  passthroughs: { containerStart: number; hostStart: number }[],
  owner: string,
): { mapLines: string[]; grantLines: string[]; error?: string } {
  const sorted = [...passthroughs].sort((a, b) => a.containerStart - b.containerStart);

  for (let i = 0; i < sorted.length; i += 1) {
    const item = sorted[i];
    if (item.containerStart >= totalIds) {
      return {
        mapLines: [],
        grantLines: [],
        error: `Container ${axis.toUpperCase()}ID ${item.containerStart} exceeds the ${totalIds} container ID space.`,
      };
    }
    if (i > 0 && item.containerStart === sorted[i - 1].containerStart) {
      return {
        mapLines: [],
        grantLines: [],
        error: `Duplicate container ${axis.toUpperCase()}ID passthrough for ${item.containerStart}.`,
      };
    }
  }

  const mapLines: string[] = [];
  let cursor = 0;
  for (const item of sorted) {
    if (item.containerStart > cursor) {
      mapLines.push(`${axis} ${cursor} ${baseOffset + cursor} ${item.containerStart - cursor}`);
    }
    mapLines.push(`${axis} ${item.containerStart} ${item.hostStart} 1`);
    cursor = item.containerStart + 1;
  }
  if (cursor < totalIds) {
    mapLines.push(`${axis} ${cursor} ${baseOffset + cursor} ${totalIds - cursor}`);
  }

  const grants: string[] = [`${owner}:${baseOffset}:${totalIds}`];
  const seen = new Set(grants);
  for (const item of sorted) {
    const insideBase = item.hostStart >= baseOffset && item.hostStart < baseOffset + totalIds;
    if (!insideBase) {
      const line = `${owner}:${item.hostStart}:1`;
      if (!seen.has(line)) {
        seen.add(line);
        grants.push(line);
      }
    }
  }

  return { mapLines, grantLines: grants };
}

function generateLxcConfig(
  baseOffsetRaw: string,
  totalIdsRaw: string,
  ownerRaw: string,
  rows: PassthroughRow[],
): GeneratedConfig {
  const baseOffset = parseStrictNonNegInt(baseOffsetRaw);
  const totalIds = parseStrictNonNegInt(totalIdsRaw);
  const owner = ownerRaw.trim() || "root";
  const emptyKeys = new Set<string>();

  if (baseOffset === null) {
    return {
      error: "Base offset must be a non-negative integer (usually 100000).",
      uidMap: "",
      gidMap: "",
      uidGrants: "",
      gidGrants: "",
      passthroughKeys: emptyKeys,
    };
  }
  if (totalIds === null || totalIds < 1) {
    return {
      error: "Container ID count must be a positive integer (usually 65536).",
      uidMap: "",
      gidMap: "",
      uidGrants: "",
      gidGrants: "",
      passthroughKeys: emptyKeys,
    };
  }

  const uList: { containerStart: number; hostStart: number }[] = [];
  const gList: { containerStart: number; hostStart: number }[] = [];
  const passthroughKeys = new Set<string>();

  for (const row of rows) {
    if (!row.containerId.trim() && !row.hostId.trim()) continue;
    const cId = parseStrictNonNegInt(row.containerId);
    const hId = parseStrictNonNegInt(row.hostId);
    if (cId === null || hId === null) {
      return {
        error: "Every passthrough row needs non-negative host and container IDs.",
        uidMap: "",
        gidMap: "",
        uidGrants: "",
        gidGrants: "",
        passthroughKeys: emptyKeys,
      };
    }
    if (row.kind === "both" || row.kind === "u") {
      uList.push({ containerStart: cId, hostStart: hId });
      passthroughKeys.add(`u-${cId}-${hId}`);
    }
    if (row.kind === "both" || row.kind === "g") {
      gList.push({ containerStart: cId, hostStart: hId });
      passthroughKeys.add(`g-${cId}-${hId}`);
    }
  }

  const uRes = buildMapForAxis("u", baseOffset, totalIds, uList, owner);
  if (uRes.error) {
    return {
      error: uRes.error,
      uidMap: "",
      gidMap: "",
      uidGrants: "",
      gidGrants: "",
      passthroughKeys: emptyKeys,
    };
  }
  const gRes = buildMapForAxis("g", baseOffset, totalIds, gList, owner);
  if (gRes.error) {
    return {
      error: gRes.error,
      uidMap: "",
      gidMap: "",
      uidGrants: "",
      gidGrants: "",
      passthroughKeys: emptyKeys,
    };
  }

  return {
    error: null,
    uidMap: uRes.mapLines.join("\n"),
    gidMap: gRes.mapLines.join("\n"),
    uidGrants: uRes.grantLines.join("\n"),
    gidGrants: gRes.grantLines.join("\n"),
    passthroughKeys,
  };
}

/** Accept Proxmox `lxc.idmap: u ...`, upstream `lxc.idmap = u ...`, or bare `u ...`. */
function stripLxcPrefix(raw: string): string {
  return raw
    .split(/\r?\n/)
    .map((line) => line.replace(/^\s*lxc\.idmap\s*[:=]\s*/i, ""))
    .join("\n");
}

function buildProxmoxConf(uidMap: string, gidMap: string): string {
  return [
    ...uidMap
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter((line) => line && !line.startsWith("#"))
      .map((line) => `lxc.idmap: ${line}`),
    ...gidMap
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter((line) => line && !line.startsWith("#"))
      .map((line) => `lxc.idmap: ${line}`),
  ].join("\n");
}

export function LxcIdmapCheckerClient() {
  const [mode, setMode] = useState<"generate" | "validate">("generate");
  const [passthroughs, setPassthroughs] = useState<PassthroughRow[]>([
    { id: 1, kind: "both", containerId: "", hostId: "" },
  ]);
  const [nextId, setNextId] = useState(2);
  const [baseOffset, setBaseOffset] = useState("100000");
  const [totalIds, setTotalIds] = useState("65536");
  const [ctid, setCtid] = useState("101");
  const [grantOwner, setGrantOwner] = useState("root");

  // Validate-mode fields
  const [rawMap, setRawMap] = useState("");
  const [rawUidGrants, setRawUidGrants] = useState("root:100000:65536\nroot:1000:1");
  const [rawGidGrants, setRawGidGrants] = useState("root:100000:65536\nroot:1000:1");

  // Optional probe
  const [queryType, setQueryType] = useState<LxcQueryType>("uid");
  const [queryId, setQueryId] = useState("1000");

  const [shown, setShown] = useState<ShownState | null>(null);
  const [stale, setStale] = useState(false);

  function splitCombinedLines(combined: string): { uidMap: string; gidMap: string } {
    const cleaned = stripLxcPrefix(combined)
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter((line) => line && !line.startsWith("#"));
    const uLines: string[] = [];
    const gLines: string[] = [];
    for (const line of cleaned) {
      if (line.startsWith("g ") || line.startsWith("g\t")) gLines.push(line);
      else uLines.push(line);
    }
    return { uidMap: uLines.join("\n"), gidMap: gLines.join("\n") };
  }

  function runGenerate(
    rows: PassthroughRow[],
    offset = baseOffset,
    count = totalIds,
    owner = grantOwner,
    container = ctid,
    qType = queryType,
    qId = queryId,
  ) {
    const gen = generateLxcConfig(offset, count, owner, rows);
    const safeCtid = /^\d+$/.test(container.trim()) ? container.trim() : "101";
    const parsedOffset = parseStrictNonNegInt(offset) ?? 100000;
    if (gen.error) {
      setShown({
        error: gen.error,
        result: null,
        lxcConf: "",
        subuid: "",
        subgid: "",
        ctid: safeCtid,
        baseOffset: parsedOffset,
        passthroughKeys: new Set(),
      });
      setStale(false);
      return;
    }
    const checked = checkLxcIdmap({
      uidMap: gen.uidMap,
      gidMap: gen.gidMap,
      grantOwner: owner,
      uidGrants: gen.uidGrants,
      gidGrants: gen.gidGrants,
      queryType: qType,
      queryId: qId,
    });
    setShown({
      error: null,
      result: checked,
      lxcConf: buildProxmoxConf(gen.uidMap, gen.gidMap),
      subuid: gen.uidGrants,
      subgid: gen.gidGrants,
      ctid: safeCtid,
      baseOffset: parsedOffset,
      passthroughKeys: gen.passthroughKeys,
    });
    setStale(false);
  }

  function runValidate(source: string) {
    const { uidMap, gidMap } = splitCombinedLines(source);
    const safeCtid = /^\d+$/.test(ctid.trim()) ? ctid.trim() : "101";
    const checked = checkLxcIdmap({
      uidMap,
      gidMap,
      grantOwner,
      uidGrants: rawUidGrants,
      gidGrants: rawGidGrants,
      queryType,
      queryId,
    });
    setShown({
      error: null,
      result: checked,
      lxcConf: buildProxmoxConf(uidMap, gidMap),
      subuid: rawUidGrants,
      subgid: rawGidGrants,
      ctid: safeCtid,
      baseOffset: parseStrictNonNegInt(baseOffset) ?? 100000,
      passthroughKeys: new Set(),
    });
    setStale(false);
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (mode === "generate") {
      runGenerate(passthroughs);
    } else {
      runValidate(rawMap);
    }
  }

  function loadSample() {
    const sampleRows: PassthroughRow[] = [
      { id: 1, kind: "both", containerId: "1000", hostId: "1000" },
    ];
    setMode("generate");
    setPassthroughs(sampleRows);
    setNextId(2);
    setBaseOffset("100000");
    setTotalIds("65536");
    setQueryType("uid");
    setQueryId("1000");
    runGenerate(sampleRows, "100000", "65536", grantOwner, ctid, "uid", "1000");
  }

  function switchMode(next: string | string[]) {
    if (next !== "generate" && next !== "validate") return;
    if (next === "validate" && shown?.lxcConf && !rawMap.trim()) {
      setRawMap(shown.lxcConf);
      setRawUidGrants(shown.subuid);
      setRawGidGrants(shown.subgid);
    }
    setMode(next);
  }

  function addRow() {
    setPassthroughs((prev) => [...prev, { id: nextId, kind: "both", containerId: "", hostId: "" }]);
    setNextId((prev) => prev + 1);
    if (shown) setStale(true);
  }

  function updateRow(id: number, patch: Partial<Omit<PassthroughRow, "id">>) {
    setPassthroughs((prev) => prev.map((row) => (row.id === id ? { ...row, ...patch } : row)));
    if (shown) setStale(true);
  }

  function removeRow(id: number) {
    setPassthroughs((prev) => prev.filter((row) => row.id !== id));
    if (shown) setStale(true);
  }

  function reset() {
    setPassthroughs([{ id: 1, kind: "both", containerId: "", hostId: "" }]);
    setNextId(2);
    setRawMap("");
    setShown(null);
    setStale(false);
  }

  const isPassthroughRange = (range: LxcRange) => {
    if (!shown) return false;
    if (shown.passthroughKeys.has(`${range.type}-${range.containerStart}-${range.hostStart}`)) {
      return true;
    }
    return Number(range.hostStart) < shown.baseOffset;
  };

  return (
    <div className="grid gap-10 border-t border-line pt-7 @3xl:grid-cols-[18.5rem_minmax(0,1fr)] @3xl:gap-10">
      <form
        className="flex min-w-0 flex-col gap-3.5 @3xl:border-r @3xl:border-line @3xl:pr-8"
        noValidate
        onSubmit={handleSubmit}
      >
        <ChoiceGroup
          choices={[
            { value: "generate", label: "Generate" },
            { value: "validate", label: "Validate config" },
          ]}
          hideLabel
          label="Mode"
          look="segmented"
          onChange={switchMode}
          value={mode}
        />

        {mode === "generate" ? (
          <>
            <div className="flex items-center justify-between gap-2">
              <span className="text-[0.8125rem] font-medium text-fg">
                Pass through (Host → Container)
              </span>
              <button
                className="cursor-pointer text-xs text-muted underline decoration-line-strong underline-offset-2 hover:text-fg"
                onClick={loadSample}
                type="button"
              >
                Try UID 1000
              </button>
            </div>

            <div className="flex flex-col gap-2">
              {passthroughs.map((row) => (
                <div
                  className="grid grid-cols-[5.75rem_minmax(0,1fr)_minmax(0,1fr)_auto] items-end gap-1.5"
                  key={row.id}
                >
                  <Select
                    hideLabel
                    label="ID type"
                    onChange={(val) => {
                      if (val === "both" || val === "u" || val === "g")
                        updateRow(row.id, { kind: val });
                    }}
                    options={[
                      { value: "both", label: "Both" },
                      { value: "u", label: "UID" },
                      { value: "g", label: "GID" },
                    ]}
                    value={row.kind}
                  />
                  <NumberField
                    hideLabel
                    label="Host ID"
                    onChange={(event) => updateRow(row.id, { hostId: event.target.value })}
                    placeholder="Host 1000"
                    value={row.hostId}
                  />
                  <NumberField
                    hideLabel
                    label="Container ID"
                    onChange={(event) => updateRow(row.id, { containerId: event.target.value })}
                    placeholder="CT 1000"
                    value={row.containerId}
                  />
                  {passthroughs.length > 1 ? (
                    <button
                      aria-label="Remove passthrough row"
                      className="h-9 cursor-pointer px-1.5 text-sm text-faint hover:text-fg"
                      onClick={() => removeRow(row.id)}
                      type="button"
                    >
                      ×
                    </button>
                  ) : null}
                </div>
              ))}
              <div>
                <Button onClick={addRow} size="sm" type="button" variant="secondary">
                  + Add mapping
                </Button>
              </div>
            </div>

            <NumberField
              label={
                <span>
                  Base offset <span className="font-normal text-faint">optional</span>
                </span>
              }
              onChange={(event) => {
                setBaseOffset(event.target.value);
                if (shown) setStale(true);
              }}
              value={baseOffset}
            />
          </>
        ) : (
          <>
            <TextArea
              hint="Paste lxc.idmap: u/g lines from /etc/pve/lxc/<ctid>.conf (colon or =)."
              label="lxc.idmap lines"
              mono
              onChange={(event) => {
                setRawMap(event.target.value);
                if (shown) setStale(true);
              }}
              placeholder={
                "lxc.idmap: u 0 100000 1000\nlxc.idmap: u 1000 1000 1\nlxc.idmap: u 1001 101001 64535\nlxc.idmap: g 0 100000 65536"
              }
              rows={7}
              spellCheck={false}
              value={rawMap}
            />
            <TextArea
              label="/etc/subuid"
              mono
              onChange={(event) => {
                setRawUidGrants(event.target.value);
                if (shown) setStale(true);
              }}
              rows={2}
              spellCheck={false}
              value={rawUidGrants}
            />
            <TextArea
              label="/etc/subgid"
              mono
              onChange={(event) => {
                setRawGidGrants(event.target.value);
                if (shown) setStale(true);
              }}
              rows={2}
              spellCheck={false}
              value={rawGidGrants}
            />
          </>
        )}

        <Disclosure title="CTID, owner & UID probe">
          <div className="flex flex-col gap-3">
            <div className="grid grid-cols-2 gap-2.5">
              <TextField
                label="Proxmox CTID"
                onChange={(event) => {
                  setCtid(event.target.value);
                  if (shown) setStale(true);
                }}
                value={ctid}
              />
              <TextField
                label="Grant owner"
                onChange={(event) => {
                  setGrantOwner(event.target.value);
                  if (shown) setStale(true);
                }}
                value={grantOwner}
              />
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <Select
                label="Probe axis"
                onChange={(val) => {
                  if (val === "uid" || val === "gid") {
                    setQueryType(val);
                    if (shown) setStale(true);
                  }
                }}
                options={[
                  { value: "uid", label: "UID" },
                  { value: "gid", label: "GID" },
                ]}
                value={queryType}
              />
              <NumberField
                label="Probe CT ID"
                onChange={(event) => {
                  setQueryId(event.target.value);
                  if (shown) setStale(true);
                }}
                value={queryId}
              />
            </div>
          </div>
        </Disclosure>

        <div className="flex items-center gap-2 pt-1">
          <Button className="flex-1" type="submit" variant="primary">
            {mode === "generate" ? "Generate" : "Validate"}
          </Button>
          {shown ? (
            <Button onClick={reset} size="md" type="button" variant="ghost">
              Reset
            </Button>
          ) : null}
        </div>
      </form>

      <section aria-label="LXC IDMap output" className="min-w-0">
        {stale ? (
          <StatusMessage className="mb-4" tone="neutral">
            Mappings changed. Click {mode === "generate" ? "Generate" : "Validate"} to update.
          </StatusMessage>
        ) : null}

        {!shown ? (
          <div className="py-6 @3xl:py-12">
            <EmptyState
              action={
                <Button onClick={loadSample} size="sm" variant="secondary">
                  Try UID/GID 1000 passthrough
                </Button>
              }
              description="Auto-splits contiguous 0–65535 ranges around passthrough UIDs/GIDs, verifies zero overlaps, and outputs /etc/pve/lxc/<ctid>.conf, /etc/subuid, and /etc/subgid."
              title="Add a passthrough UID/GID or paste an existing map"
            />
          </div>
        ) : shown.error ? (
          <StatusMessage tone="danger">{shown.error}</StatusMessage>
        ) : shown.result?.status === "invalid" ? (
          <StatusMessage tone="danger">
            {shown.result.issues.map((issue) => issue.message).join(" ")}
          </StatusMessage>
        ) : shown.result?.values ? (
          <div className={cx("flex flex-col gap-5 transition-opacity", stale && "opacity-60")}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <StatusDot tone={shown.result.values.warningCount > 0 ? "warning" : "success"}>
                {shown.result.values.warningCount > 0
                  ? `${shown.result.values.ranges.length} ranges · ${shown.result.values.warningCount} warning${shown.result.values.warningCount === 1 ? "" : "s"}`
                  : `${shown.result.values.ranges.length} ranges mapped · 0 overlaps · 0 gaps`}
                {shown.result.values.query.hostId !== null
                  ? ` · CT ${shown.result.values.query.type.toUpperCase()} ${shown.result.values.query.id} → Host ${shown.result.values.query.hostId} (${shown.result.values.query.grantStatus})`
                  : ""}
              </StatusDot>
              <ActionButton
                kind="copy"
                label="Copy summary"
                size="sm"
                text={() => (shown.result ? formatLxcReport(shown.result) : "")}
                variant="ghost"
              />
            </div>

            {shown.result.values.findings.length > 0 ? (
              <StatusMessage tone="warning">
                {shown.result.values.findings.map((finding) => finding.message).join(" ")}
              </StatusMessage>
            ) : null}

            <DataTable
              columns={[
                {
                  key: "type",
                  label: "Axis",
                  render: (row: LxcRange) => (
                    <span className="font-mono text-xs text-muted">
                      {row.type === "u" ? "UID" : "GID"}
                    </span>
                  ),
                },
                {
                  key: "containerStart",
                  label: "Container",
                  render: (row: LxcRange) => {
                    const direct = isPassthroughRange(row);
                    return (
                      <span
                        className={cx(
                          "tabular font-mono text-xs",
                          direct ? "font-semibold text-accent-text" : "text-fg",
                        )}
                      >
                        {row.containerStart === row.containerEnd
                          ? row.containerStart
                          : `${row.containerStart} – ${row.containerEnd}`}
                      </span>
                    );
                  },
                },
                {
                  key: "hostStart",
                  label: "Host",
                  render: (row: LxcRange) => {
                    const direct = isPassthroughRange(row);
                    return (
                      <span
                        className={cx(
                          "tabular font-mono text-xs",
                          direct ? "font-semibold text-accent-text" : "text-fg",
                        )}
                      >
                        {row.hostStart === row.hostEnd
                          ? row.hostStart
                          : `${row.hostStart} – ${row.hostEnd}`}
                      </span>
                    );
                  },
                },
                {
                  key: "length",
                  label: "Count",
                  type: "number",
                  render: (row: LxcRange) => (
                    <span className="tabular font-mono text-xs text-muted">
                      {Number(row.length).toLocaleString("en-US")}
                    </span>
                  ),
                },
                {
                  key: "kind",
                  label: "Type",
                  render: (row: LxcRange) =>
                    isPassthroughRange(row) ? (
                      <StatusDot tone="success">Passthrough</StatusDot>
                    ) : (
                      <span className="text-xs text-muted">Unprivileged</span>
                    ),
                },
              ]}
              label="LXC ID mapping ranges"
              rowKey={(row: LxcRange) => `${row.type}-${row.containerStart}-${row.hostStart}`}
              rows={shown.result.values.ranges}
            />

            <Tabs
              items={[
                {
                  id: "lxc-conf",
                  label: `/etc/pve/lxc/${shown.ctid}.conf`,
                  content: (
                    <CodeBlock
                      code={shown.lxcConf}
                      highlight={(line) => {
                        const parts = line.replace(/^lxc\.idmap:\s*/, "").split(/\s+/);
                        return parts.length === 4 && Number(parts[2]) < shown.baseOffset;
                      }}
                      language="conf"
                      title="lxc.idmap lines"
                    />
                  ),
                },
                {
                  id: "subuid",
                  label: "/etc/subuid",
                  content: (
                    <CodeBlock
                      code={shown.subuid.trim() || "# No /etc/subuid entries"}
                      language="conf"
                      title="/etc/subuid"
                    />
                  ),
                },
                {
                  id: "subgid",
                  label: "/etc/subgid",
                  content: (
                    <CodeBlock
                      code={shown.subgid.trim() || "# No /etc/subgid entries"}
                      language="conf"
                      title="/etc/subgid"
                    />
                  ),
                },
              ]}
              label="Proxmox LXC configuration files"
            />
          </div>
        ) : null}
      </section>
    </div>
  );
}
