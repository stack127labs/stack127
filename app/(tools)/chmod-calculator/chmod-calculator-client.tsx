"use client";

import { type FormEvent, useState } from "react";
import { Button } from "@/components/ui/button";
import { Checkbox, ChoiceGroup, Switch } from "@/components/ui/choices";
import { CodeBlock } from "@/components/ui/code-block";
import { DataTable } from "@/components/ui/data-table";
import { Disclosure } from "@/components/ui/disclosure";
import { EmptyState } from "@/components/ui/empty-state";
import { Stats } from "@/components/ui/results";
import { StatusMessage } from "@/components/ui/status-message";
import { cx } from "@/components/ui/styles";
import { TextField } from "@/components/ui/text-field";
import {
  bitsFromMode,
  type ChmodBits,
  type ChmodValidResult,
  calculateChmod,
  modeFromBits,
} from "@/lib/chmod-calculator/engine";

const PRESETS = [
  { value: "755", label: "755 · Script / Dir" },
  { value: "644", label: "644 · Web file" },
  { value: "600", label: "600 · SSH key" },
  { value: "2775", label: "2775 · Team dir" },
] as const;

type MatrixRow = {
  id: "owner" | "group" | "others";
  label: string;
  read: keyof ChmodBits;
  write: keyof ChmodBits;
  execute: keyof ChmodBits;
};

const MATRIX_ROWS: MatrixRow[] = [
  {
    id: "owner",
    label: "Owner (u)",
    read: "ownerRead",
    write: "ownerWrite",
    execute: "ownerExecute",
  },
  {
    id: "group",
    label: "Group (g)",
    read: "groupRead",
    write: "groupWrite",
    execute: "groupExecute",
  },
  {
    id: "others",
    label: "Other (o)",
    read: "othersRead",
    write: "othersWrite",
    execute: "othersExecute",
  },
];

const EMPTY_BITS: ChmodBits = bitsFromMode(0);

function hasAnyBit(bits: ChmodBits): boolean {
  return (
    bits.setuid ||
    bits.setgid ||
    bits.sticky ||
    bits.ownerRead ||
    bits.ownerWrite ||
    bits.ownerExecute ||
    bits.groupRead ||
    bits.groupWrite ||
    bits.groupExecute ||
    bits.othersRead ||
    bits.othersWrite ||
    bits.othersExecute
  );
}

function parseSymbolic(raw: string): ChmodBits | null {
  const trimmed = raw.trim();
  const nine = trimmed.length === 10 && /^[-dlcbps]/.test(trimmed) ? trimmed.slice(1) : trimmed;
  if (nine.length !== 9) return null;
  const [or, ow, ox, gr, gw, gx, otr, otw, otx] = nine;
  if (
    (or !== "r" && or !== "-") ||
    (ow !== "w" && ow !== "-") ||
    (ox !== "x" && ox !== "-" && ox !== "s" && ox !== "S") ||
    (gr !== "r" && gr !== "-") ||
    (gw !== "w" && gw !== "-") ||
    (gx !== "x" && gx !== "-" && gx !== "s" && gx !== "S") ||
    (otr !== "r" && otr !== "-") ||
    (otw !== "w" && otw !== "-") ||
    (otx !== "x" && otx !== "-" && otx !== "t" && otx !== "T")
  ) {
    return null;
  }
  return {
    setuid: ox === "s" || ox === "S",
    setgid: gx === "s" || gx === "S",
    sticky: otx === "t" || otx === "T",
    ownerRead: or === "r",
    ownerWrite: ow === "w",
    ownerExecute: ox === "x" || ox === "s",
    groupRead: gr === "r",
    groupWrite: gw === "w",
    groupExecute: gx === "x" || gx === "s",
    othersRead: otr === "r",
    othersWrite: otw === "w",
    othersExecute: otx === "x" || otx === "t",
  };
}

function shellArg(rawPath: string): { needsSeparator: boolean; quoted: string } {
  const clean = rawPath.trim() || "./deploy.sh";
  const needsSeparator = clean.startsWith("-");
  const quoted = /^[a-zA-Z0-9._/@:+-]+$/.test(clean)
    ? clean
    : `'${clean.replaceAll("'", "'\\''")}'`;
  return { needsSeparator, quoted };
}

function displayOctal(mode: number): string {
  return mode >= 0o1000 ? mode.toString(8).padStart(4, "0") : mode.toString(8).padStart(3, "0");
}

function buildCommand(mode: number, targetPath: string, recursive: boolean): string {
  const { needsSeparator, quoted } = shellArg(targetPath);
  const flags = recursive ? "-R " : "";
  const sep = needsSeparator ? "-- " : "";
  return `chmod ${flags}${displayOctal(mode)} ${sep}${quoted}`;
}

function digitForRow(bits: ChmodBits, row: MatrixRow): number {
  return (bits[row.read] ? 4 : 0) + (bits[row.write] ? 2 : 0) + (bits[row.execute] ? 1 : 0);
}

type ShownState = {
  result: ChmodValidResult;
  command: string;
};

export function ChmodCalculatorClient() {
  const [bits, setBits] = useState<ChmodBits>(EMPTY_BITS);
  const [octalText, setOctalText] = useState("");
  const [symbolicText, setSymbolicText] = useState("");
  const [targetPath, setTargetPath] = useState("");
  const [recursive, setRecursive] = useState(false);
  const [editSource, setEditSource] = useState<"octal" | "symbolic" | "bits">("octal");
  const [octalError, setOctalError] = useState<string | null>(null);
  const [symbolicError, setSymbolicError] = useState<string | null>(null);
  const [shown, setShown] = useState<ShownState | null>(null);
  const [stale, setStale] = useState(false);

  const hasModeDraft = octalText.trim() !== "" || symbolicText.trim() !== "" || hasAnyBit(bits);
  const dirty = hasModeDraft || targetPath.trim() !== "" || recursive;

  const activePreset =
    shown && !stale
      ? (PRESETS.find((preset) => preset.value === displayOctal(shown.result.mode))?.value ?? "")
      : "";

  function commitResult(
    result: ChmodValidResult,
    nextPath = targetPath,
    nextRecursive = recursive,
  ) {
    setShown({
      result,
      command: buildCommand(result.mode, nextPath, nextRecursive),
    });
    setStale(false);
  }

  function applyPreset(presetValue: string) {
    const calc = calculateChmod(presetValue);
    if (calc.status !== "valid") return;
    setBits(calc.bits);
    setOctalText(displayOctal(calc.mode));
    setSymbolicText(calc.symbolic);
    setEditSource("bits");
    setOctalError(null);
    setSymbolicError(null);
    commitResult(calc);
  }

  function handlePresetChange(value: string | string[]) {
    if (typeof value !== "string" || !value) return;
    applyPreset(value);
  }

  function handleOctalChange(raw: string) {
    setOctalText(raw);
    setEditSource("octal");
    setOctalError(null);
    setSymbolicError(null);
    if (shown) setStale(true);

    if (raw.trim() === "") {
      setBits(EMPTY_BITS);
      setSymbolicText("");
      return;
    }
    const calc = calculateChmod(raw);
    if (calc.status === "valid") {
      setBits(calc.bits);
      setSymbolicText(calc.symbolic);
    }
  }

  function handleSymbolicChange(raw: string) {
    setSymbolicText(raw);
    setEditSource("symbolic");
    setOctalError(null);
    setSymbolicError(null);
    if (shown) setStale(true);

    if (raw.trim() === "") {
      setBits(EMPTY_BITS);
      setOctalText("");
      return;
    }
    const parsed = parseSymbolic(raw);
    if (parsed) {
      setBits(parsed);
      setOctalText(displayOctal(modeFromBits(parsed)));
    }
  }

  function toggleBit(key: keyof ChmodBits) {
    const nextBits: ChmodBits = { ...bits, [key]: !bits[key] };
    const calc = calculateChmod(nextBits);
    if (calc.status !== "valid") return;
    setBits(nextBits);
    setEditSource("bits");
    setOctalText(displayOctal(calc.mode));
    setSymbolicText(calc.symbolic);
    setOctalError(null);
    setSymbolicError(null);
    if (shown) setStale(true);
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setOctalError(null);
    setSymbolicError(null);

    if (!hasModeDraft) {
      setOctalError("Enter an octal mode (like 755), symbolic string, or check permissions below.");
      return;
    }

    if (editSource === "octal" && octalText.trim() !== "") {
      const calc = calculateChmod(octalText);
      if (calc.status === "invalid") {
        setOctalError(calc.message);
        return;
      }
      setBits(calc.bits);
      setOctalText(displayOctal(calc.mode));
      setSymbolicText(calc.symbolic);
      commitResult(calc);
      return;
    }

    if (editSource === "symbolic" && symbolicText.trim() !== "") {
      const parsed = parseSymbolic(symbolicText);
      if (!parsed) {
        setSymbolicError("Enter 9 permission characters like rwxr-xr-x.");
        return;
      }
      const calc = calculateChmod(parsed);
      if (calc.status !== "valid") return;
      setBits(calc.bits);
      setOctalText(displayOctal(calc.mode));
      setSymbolicText(calc.symbolic);
      commitResult(calc);
      return;
    }

    const calc = calculateChmod(bits);
    if (calc.status !== "valid") return;
    setOctalText(displayOctal(calc.mode));
    setSymbolicText(calc.symbolic);
    commitResult(calc);
  }

  function reset() {
    setBits(EMPTY_BITS);
    setOctalText("");
    setSymbolicText("");
    setTargetPath("");
    setRecursive(false);
    setEditSource("octal");
    setOctalError(null);
    setSymbolicError(null);
    setShown(null);
    setStale(false);
  }

  return (
    <div className="flex flex-col gap-6 border-t border-line pt-7">
      <form className="flex flex-col gap-5" noValidate onSubmit={handleSubmit}>
        <ChoiceGroup
          choices={PRESETS.map((preset) => ({ value: preset.value, label: preset.label }))}
          hideLabel
          label="Common chmod presets"
          look="chips"
          onChange={handlePresetChange}
          value={activePreset}
        />

        <div className="grid grid-cols-1 gap-3 @xl:grid-cols-3">
          <TextField
            autoComplete="off"
            error={octalError}
            label="Octal"
            maxLength={4}
            onChange={(event) => handleOctalChange(event.target.value)}
            placeholder="755"
            spellCheck={false}
            value={octalText}
          />
          <TextField
            autoComplete="off"
            error={symbolicError}
            label="Symbolic"
            maxLength={10}
            onChange={(event) => handleSymbolicChange(event.target.value)}
            placeholder="rwxr-xr-x"
            spellCheck={false}
            value={symbolicText}
          />
          <TextField
            autoComplete="off"
            label={
              <span>
                Path <span className="font-normal text-faint">optional</span>
              </span>
            }
            onChange={(event) => {
              setTargetPath(event.target.value);
              if (shown) setStale(true);
            }}
            placeholder="./deploy.sh"
            spellCheck={false}
            value={targetPath}
          />
        </div>

        <DataTable
          columns={[
            {
              key: "label",
              label: "Scope",
              render: (row: MatrixRow) => <span className="font-medium text-fg">{row.label}</span>,
            },
            {
              key: "read",
              label: "Read (4)",
              render: (row: MatrixRow) => (
                <Checkbox
                  aria-label={`${row.label} read`}
                  checked={bits[row.read]}
                  label={
                    <span
                      className={cx("font-mono text-xs", bits[row.read] ? "text-fg" : "text-faint")}
                    >
                      {bits[row.read] ? "r" : "—"}
                    </span>
                  }
                  onChange={() => toggleBit(row.read)}
                />
              ),
            },
            {
              key: "write",
              label: "Write (2)",
              render: (row: MatrixRow) => (
                <Checkbox
                  aria-label={`${row.label} write`}
                  checked={bits[row.write]}
                  label={
                    <span
                      className={cx(
                        "font-mono text-xs",
                        bits[row.write] ? "text-fg" : "text-faint",
                      )}
                    >
                      {bits[row.write] ? "w" : "—"}
                    </span>
                  }
                  onChange={() => toggleBit(row.write)}
                />
              ),
            },
            {
              key: "execute",
              label: "Execute (1)",
              render: (row: MatrixRow) => (
                <Checkbox
                  aria-label={`${row.label} execute`}
                  checked={bits[row.execute]}
                  label={
                    <span
                      className={cx(
                        "font-mono text-xs",
                        bits[row.execute] ? "text-fg" : "text-faint",
                      )}
                    >
                      {bits[row.execute] ? "x" : "—"}
                    </span>
                  }
                  onChange={() => toggleBit(row.execute)}
                />
              ),
            },
            {
              key: "digit",
              label: "Value",
              type: "number",
              render: (row: MatrixRow) => {
                if (!hasModeDraft) {
                  return <span className="tabular font-mono text-sm text-faint">—</span>;
                }
                const digit = digitForRow(bits, row);
                return (
                  <span
                    className={cx(
                      "tabular font-mono text-sm",
                      row.id === "owner" ? "font-semibold text-accent-text" : "font-medium text-fg",
                    )}
                  >
                    {digit}
                  </span>
                );
              },
            },
          ]}
          label="Permission matrix"
          rowKey="id"
          rows={MATRIX_ROWS}
        />

        <Disclosure
          defaultOpen={bits.setuid || bits.setgid || bits.sticky}
          title="Special bits (SUID · SGID · Sticky) & Recursive (-R)"
        >
          <div className="grid grid-cols-1 gap-3 @xl:grid-cols-2">
            <Switch
              checked={bits.setuid}
              description="4000 · Run file with owner privileges"
              label="Setuid (SUID)"
              onChange={() => toggleBit("setuid")}
            />
            <Switch
              checked={bits.setgid}
              description="2000 · Inherit directory group on new files"
              label="Setgid (SGID)"
              onChange={() => toggleBit("setgid")}
            />
            <Switch
              checked={bits.sticky}
              description="1000 · Only owners can delete files in directory"
              label="Sticky bit"
              onChange={() => toggleBit("sticky")}
            />
            <Switch
              checked={recursive}
              description="Apply mode to subdirectories and files inside"
              label="Recursive (-R)"
              onChange={(event) => {
                setRecursive(event.target.checked);
                if (shown) setStale(true);
              }}
            />
          </div>
        </Disclosure>

        <div className="flex items-center gap-2">
          <Button type="submit" variant="primary">
            Calculate
          </Button>
          {dirty || shown ? (
            <Button onClick={reset} size="md" type="button" variant="ghost">
              Reset
            </Button>
          ) : null}
        </div>
      </form>

      <section aria-label="Calculated chmod command" className="border-t border-line pt-5">
        {stale ? (
          <StatusMessage className="mb-4" tone="neutral">
            Permissions changed. Click Calculate to update.
          </StatusMessage>
        ) : null}

        {!shown ? (
          <div className="py-4">
            <EmptyState
              action={
                <Button onClick={() => applyPreset("755")} size="sm" variant="secondary">
                  Try 755 · Script / Dir
                </Button>
              }
              description="Converts between octal, symbolic notation, and permission checkboxes, flags world-writable modes, and generates a copy-ready chmod command."
              title="Enter a chmod mode or select permissions"
            />
          </div>
        ) : (
          <div className={cx("flex flex-col gap-4 transition-opacity", stale && "opacity-60")}>
            <Stats
              items={[
                {
                  label: "Octal",
                  value: (
                    <span className="font-mono text-accent-text">
                      {displayOctal(shown.result.mode)}
                    </span>
                  ),
                },
                {
                  label: "Symbolic",
                  value: <span className="font-mono">{shown.result.symbolic}</span>,
                },
                {
                  label: "Special bits",
                  value:
                    shown.result.activeSpecialBits.length > 0
                      ? shown.result.activeSpecialBits.join(" · ")
                      : "None",
                },
              ]}
            />

            {shown.result.othersWrite ? (
              <StatusMessage tone="warning">{shown.result.context[0]}</StatusMessage>
            ) : null}

            {shown.result.specialContext.length > 0 ? (
              <StatusMessage tone="neutral">{shown.result.specialContext.join(" ")}</StatusMessage>
            ) : null}

            <CodeBlock code={shown.command} highlight={() => true} language="sh" title="Command" />
          </div>
        )}
      </section>
    </div>
  );
}
