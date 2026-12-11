"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { ActionButton } from "@/components/ui/action-button";
import { Button } from "@/components/ui/button";
import { DataTable } from "@/components/ui/data-table";
import { DetailList, StatusDot } from "@/components/ui/results";
import { TextField } from "@/components/ui/text-field";
import {
  convertName,
  LABEL_PROBLEM_TEXT,
  MAX_NAME_OCTETS,
  octetLength,
} from "@/lib/domain/punycode";
import { syncDomainUrlQuery } from "@/lib/domain/ui-helpers";
import {
  analyzeScripts,
  describeCharactersWithNames,
  loadUnicodeNames,
  mapLabel,
  UNICODE_VERSION,
} from "@/lib/domain/unicode-client";

const EXAMPLES = [
  { label: "münchen.de", value: "münchen.de", side: "unicode" as const },
  { label: "xn--fsqu00a.com", value: "xn--fsqu00a.com", side: "ascii" as const },
  { label: "p\u0430ypal.com (spoof)", value: "p\u0430ypal.com", side: "unicode" as const },
];

type LabelTableRow = {
  id: string;
  position: string;
  unicode: string;
  ascii: string;
  scripts: string;
  mixed: boolean;
  latinMixed: boolean;
  hasProblems: boolean;
};

type CharTableRow = {
  id: string;
  character: string;
  codePoint: string;
  name: string;
  script: string;
  suspicious: boolean;
};

function stripUrlWrapper(input: string): string {
  const trimmed = input.trim();
  if (/^https?:\/\//i.test(trimmed)) {
    try {
      return new URL(trimmed).hostname;
    } catch {
      return trimmed;
    }
  }
  return trimmed.replace(/[/?#].*$/, "");
}

export function PunycodeConverterClient() {
  const [activeSide, setActiveSide] = useState<"unicode" | "ascii">("unicode");
  const [rawInput, setRawInput] = useState("münchen.de");
  const [unicodeNames, setUnicodeNames] = useState<Record<string, string> | null>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const initial = params.get("name")?.trim();
    if (initial) {
      setActiveSide(initial.toLowerCase().includes("xn--") ? "ascii" : "unicode");
      setRawInput(initial);
    }
  }, []);

  const analysis = useMemo(() => {
    const cleaned = stripUrlWrapper(rawInput);
    if (!cleaned) return null;

    const converted = convertName(cleaned, mapLabel);
    const labelRows: LabelTableRow[] = converted.labels.map((label, index) => {
      const scripts = analyzeScripts(label.unicode);
      const isTld = converted.labels.length > 1 && index === converted.labels.length - 1;
      const nonAsciiChars = describeCharactersWithNames(label.unicode, unicodeNames).filter(
        (c) => (c.character.codePointAt(0) ?? 0) >= 0x80,
      );
      const scriptSummary = scripts.scripts.length
        ? scripts.scripts.join(" + ")
        : nonAsciiChars.length
          ? "Common"
          : "ASCII";
      const sampleChar = nonAsciiChars[0]
        ? ` (${nonAsciiChars[0].codePoint} ${nonAsciiChars[0].character})`
        : "";
      return {
        id: `label-${index}`,
        position: isTld ? `${index + 1} (TLD)` : String(index + 1),
        unicode: label.unicode || "—",
        ascii: label.ascii || "—",
        scripts: `${scriptSummary}${sampleChar}`,
        mixed: scripts.mixed,
        latinMixed: scripts.latinMixedWithOther,
        hasProblems: label.problems.length > 0,
      };
    });

    const anyLatinMixed = labelRows.some((r) => r.latinMixed);
    const anyMixed = labelRows.some((r) => r.mixed);
    const allScripts = [
      ...new Set(converted.labels.flatMap((label) => analyzeScripts(label.unicode).scripts)),
    ].sort();

    // Build character breakdown for non-ASCII characters (and all letters in mixed-script labels).
    const charRows: CharTableRow[] = [];
    converted.labels.forEach((label, labelIndex) => {
      const labelScripts = analyzeScripts(label.unicode);
      const chars = describeCharactersWithNames(label.unicode, unicodeNames);
      chars.forEach((c, charIndex) => {
        const cp = c.character.codePointAt(0) ?? 0;
        const isSuspicious = labelScripts.latinMixedWithOther && c.script !== "Latin" && cp >= 0x80;
        if (cp >= 0x80 || labelScripts.mixed) {
          charRows.push({
            id: `${labelIndex}-${charIndex}-${c.codePoint}`,
            character: c.character,
            codePoint: c.codePoint,
            name: c.name,
            script: c.script,
            suspicious: isSuspicious,
          });
        }
      });
    });

    const asciiBytes = octetLength(converted.ascii);
    const valid = converted.problems.length === 0;

    return {
      converted,
      labelRows,
      charRows,
      anyLatinMixed,
      anyMixed,
      allScripts,
      asciiBytes,
      valid,
    };
  }, [rawInput, unicodeNames]);

  const needsNames = Boolean(analysis && analysis.charRows.length > 0);
  useEffect(() => {
    if (!needsNames || unicodeNames) return;
    let active = true;
    void loadUnicodeNames().then((names) => {
      if (active) setUnicodeNames(names);
    });
    return () => {
      active = false;
    };
  }, [needsNames, unicodeNames]);

  const unicodeValue = activeSide === "unicode" ? rawInput : (analysis?.converted.unicode ?? "");
  const asciiValue = activeSide === "ascii" ? rawInput : (analysis?.converted.ascii ?? "");

  function selectExample(example: (typeof EXAMPLES)[number]) {
    setActiveSide(example.side);
    setRawInput(example.value);
    syncDomainUrlQuery({ name: example.value });
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-faint">Try:</span>
          {EXAMPLES.map((example) => (
            <Button
              key={example.value}
              onClick={() => selectExample(example)}
              size="sm"
              type="button"
              variant="secondary"
            >
              <span className="font-mono text-xs">{example.label}</span>
            </Button>
          ))}
        </div>
        {analysis ? (
          <ActionButton
            kind="share"
            title={`Punycode conversion for ${analysis.converted.unicode}`}
            url={
              typeof window !== "undefined"
                ? `${window.location.origin}${window.location.pathname}?name=${encodeURIComponent(analysis.converted.unicode)}`
                : undefined
            }
            variant="ghost"
          />
        ) : null}
      </div>

      <div className="grid gap-4 @2xl:grid-cols-2">
        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-2">
          <TextField
            autoCapitalize="none"
            autoComplete="off"
            label="Unicode (IDN)"
            name="unicode"
            onChange={(event) => {
              setActiveSide("unicode");
              setRawInput(event.target.value);
            }}
            placeholder="münchen.de"
            spellCheck={false}
            value={unicodeValue}
          />
          <div className="mt-[1.625rem]">
            <ActionButton
              disabled={!unicodeValue.trim()}
              kind="copy"
              label="Copy"
              text={unicodeValue}
              variant="secondary"
            />
          </div>
        </div>

        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-2">
          <TextField
            autoCapitalize="none"
            autoComplete="off"
            label="ASCII (Punycode)"
            name="ascii"
            onChange={(event) => {
              setActiveSide("ascii");
              setRawInput(event.target.value);
            }}
            placeholder="xn--mnchen-3ya.de"
            spellCheck={false}
            value={asciiValue}
          />
          <div className="mt-[1.625rem]">
            <ActionButton
              disabled={!asciiValue.trim()}
              kind="copy"
              label="Copy"
              text={asciiValue}
              variant="secondary"
            />
          </div>
        </div>
      </div>

      {analysis ? (
        <div className="flex flex-col gap-6 border-t border-line pt-6">
          <DetailList
            inline
            items={[
              {
                label: `UTS-46 status (Unicode ${UNICODE_VERSION})`,
                value: analysis.valid ? (
                  <StatusDot tone="success">Valid</StatusDot>
                ) : (
                  <StatusDot tone="danger">
                    {analysis.converted.problems.length}{" "}
                    {analysis.converted.problems.length === 1 ? "issue" : "issues"}
                  </StatusDot>
                ),
              },
              {
                label: "Scripts",
                value: analysis.allScripts.length
                  ? analysis.allScripts.length === 1
                    ? `${analysis.allScripts[0]} only (single script)`
                    : analysis.allScripts.join(" + ")
                  : "ASCII only",
              },
              {
                label: "Homograph risk",
                value: analysis.anyLatinMixed ? (
                  <StatusDot tone="warning">
                    Mixed Latin + non-Latin script (possible spoof)
                  </StatusDot>
                ) : analysis.anyMixed ? (
                  <StatusDot tone="warning">Mixed scripts in one label</StatusDot>
                ) : (
                  <StatusDot tone="success">No mixed-script label</StatusDot>
                ),
              },
              {
                label: "DNS wire length",
                value: (
                  <span className="font-mono">
                    {analysis.asciiBytes} / {MAX_NAME_OCTETS} bytes
                  </span>
                ),
              },
            ]}
          />

          {!analysis.valid ? (
            <div className="flex flex-col gap-1.5">
              {analysis.converted.problems.map((problem) => (
                <StatusDot key={problem} tone="danger">
                  {LABEL_PROBLEM_TEXT[problem]}
                </StatusDot>
              ))}
            </div>
          ) : null}

          <DataTable
            columns={[
              {
                key: "position",
                label: "Label",
                render: (row: LabelTableRow) => (
                  <span className="font-mono text-xs text-muted">{row.position}</span>
                ),
                value: (row: LabelTableRow) => row.position,
              },
              {
                key: "unicode",
                label: "Unicode",
                render: (row: LabelTableRow) => (
                  <span className="font-mono text-sm text-fg">{row.unicode}</span>
                ),
                value: (row: LabelTableRow) => row.unicode,
              },
              {
                key: "ascii",
                label: "Punycode",
                render: (row: LabelTableRow) => (
                  <span
                    className={
                      row.ascii.startsWith("xn--")
                        ? "font-mono text-sm text-accent-text"
                        : "font-mono text-sm text-muted"
                    }
                  >
                    {row.ascii}
                  </span>
                ),
                value: (row: LabelTableRow) => row.ascii,
              },
              {
                key: "scripts",
                label: "Script",
                render: (row: LabelTableRow) =>
                  row.latinMixed ? (
                    <StatusDot tone="warning">{row.scripts}</StatusDot>
                  ) : (
                    <span className="text-xs text-muted">{row.scripts}</span>
                  ),
                value: (row: LabelTableRow) => row.scripts,
              },
            ]}
            label="Per-label Punycode conversion"
            rowKey="id"
            rows={analysis.labelRows}
          />

          {analysis.charRows.length ? (
            <div className="flex flex-col gap-2">
              <h2 className="text-sm font-medium text-fg">Character &amp; codepoint inspection</h2>
              <DataTable
                columns={[
                  {
                    key: "character",
                    label: "Char",
                    render: (row: CharTableRow) => (
                      <span className="font-mono text-base text-fg">{row.character}</span>
                    ),
                    value: (row: CharTableRow) => row.character,
                  },
                  {
                    key: "codePoint",
                    label: "Codepoint",
                    render: (row: CharTableRow) => (
                      <span className="font-mono text-xs text-muted">{row.codePoint}</span>
                    ),
                    value: (row: CharTableRow) => row.codePoint,
                  },
                  {
                    key: "name",
                    label: "Unicode name",
                    render: (row: CharTableRow) => (
                      <span className="text-xs text-fg">{row.name}</span>
                    ),
                    value: (row: CharTableRow) => row.name,
                  },
                  {
                    key: "script",
                    label: "Script",
                    render: (row: CharTableRow) =>
                      row.suspicious ? (
                        <StatusDot className="whitespace-nowrap" tone="warning">
                          {row.script} (lookalike)
                        </StatusDot>
                      ) : (
                        <span className="text-xs text-muted">{row.script}</span>
                      ),
                    value: (row: CharTableRow) => row.script,
                  },
                ]}
                label="Unicode character breakdown"
                rowKey="id"
                rows={analysis.charRows}
              />
            </div>
          ) : null}

          {analysis.valid && analysis.converted.ascii.includes(".") ? (
            <div className="flex flex-wrap gap-4 text-xs">
              <Link
                className="text-muted underline-offset-4 hover:text-fg hover:underline"
                href={`/domain-lookup?name=${encodeURIComponent(analysis.converted.unicode)}`}
              >
                Check WHOIS / RDAP for {analysis.converted.unicode} →
              </Link>
              <Link
                className="text-muted underline-offset-4 hover:text-fg hover:underline"
                href={`/dns-lookup?name=${encodeURIComponent(analysis.converted.ascii)}`}
              >
                Query DNS for {analysis.converted.ascii} →
              </Link>
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
