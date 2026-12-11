/**
 * Lightweight browser-only UTS-46 + script analysis module for /punycode-converter.
 * Keeps the 1.45 MB unicode-names.json table out of the initial JS chunk and loads
 * official Unicode character names on demand only when non-ASCII characters appear.
 */

import idnaData from "./data/idna-mapping.json" with { type: "json" };
import scriptData from "./data/unicode-scripts.json" with { type: "json" };

type Range = [number, number, string];

const idnaRanges = idnaData.ranges as Range[];
const scriptRanges = scriptData.ranges as Range[];

export const UNICODE_VERSION = idnaData.unicodeVersion as string;

function lookup(ranges: Range[], codePoint: number): string | null {
  let low = 0;
  let high = ranges.length - 1;
  while (low <= high) {
    const mid = (low + high) >> 1;
    const [start, end, value] = ranges[mid];
    if (codePoint < start) high = mid - 1;
    else if (codePoint > end) low = mid + 1;
    else return value;
  }
  return null;
}

function idnaStatus(codePoint: number): { status: string; mapping: string | null } {
  const raw = lookup(idnaRanges, codePoint);
  if (raw === null) return { status: "disallowed", mapping: null };
  const [status, mapping] = raw.split(":");
  if (!mapping) return { status, mapping: null };
  const replacement = mapping
    .split(",")
    .filter(Boolean)
    .map((hex) => String.fromCodePoint(Number.parseInt(hex, 16)))
    .join("");
  return { status, mapping: replacement };
}

export function scriptOf(codePoint: number): string {
  return lookup(scriptRanges, codePoint) ?? "Unknown";
}

function isLdhAscii(codePoint: number) {
  return (
    (codePoint >= 0x61 && codePoint <= 0x7a) ||
    (codePoint >= 0x41 && codePoint <= 0x5a) ||
    (codePoint >= 0x30 && codePoint <= 0x39) ||
    codePoint === 0x2d
  );
}

export function mapLabel(
  label: string,
  options: { useStd3AsciiRules?: boolean } = {},
): { output: string; disallowed: boolean; disallowedCharacters: string[] } {
  const useStd3 = options.useStd3AsciiRules !== false;
  let output = "";
  const disallowedCharacters: string[] = [];
  for (const character of label) {
    const codePoint = character.codePointAt(0) as number;
    const { status, mapping } = idnaStatus(codePoint);
    if (status === "mapped" || status === "disallowed_STD3_mapped") {
      output += mapping ?? character;
      continue;
    }
    if (status === "ignored") continue;
    if (status === "disallowed" || status === "disallowed_STD3_valid") {
      disallowedCharacters.push(character);
      output += character;
      continue;
    }
    if (useStd3 && codePoint < 0x80 && !isLdhAscii(codePoint)) {
      disallowedCharacters.push(character);
    }
    output += character;
  }
  return { output, disallowed: disallowedCharacters.length > 0, disallowedCharacters };
}

const NEUTRAL_SCRIPTS = new Set(["Common", "Inherited", "Unknown"]);

export type ScriptAnalysis = {
  scripts: string[];
  mixed: boolean;
  latinMixedWithOther: boolean;
};

export function analyzeScripts(label: string): ScriptAnalysis {
  const scripts = new Set<string>();
  for (const character of label) {
    const script = scriptOf(character.codePointAt(0) as number);
    if (!NEUTRAL_SCRIPTS.has(script)) scripts.add(script);
  }
  const list = [...scripts].sort();
  return {
    scripts: list,
    mixed: list.length > 1,
    latinMixedWithOther: list.length > 1 && list.includes("Latin"),
  };
}

let cachedNames: Record<string, string> | null = null;
let namesPromise: Promise<Record<string, string>> | null = null;

export function loadUnicodeNames(): Promise<Record<string, string>> {
  if (cachedNames) return Promise.resolve(cachedNames);
  if (!namesPromise) {
    namesPromise = import("./data/unicode-names.json").then((mod) => {
      const names = (mod.default?.names ?? {}) as Record<string, string>;
      cachedNames = names;
      return names;
    });
  }
  return namesPromise;
}

const HANGUL_LEADS = [
  "G",
  "GG",
  "N",
  "D",
  "DD",
  "R",
  "M",
  "B",
  "BB",
  "S",
  "SS",
  "",
  "J",
  "JJ",
  "C",
  "K",
  "T",
  "P",
  "H",
];
const HANGUL_VOWELS = [
  "A",
  "AE",
  "YA",
  "YAE",
  "EO",
  "E",
  "YEO",
  "YE",
  "O",
  "WA",
  "WAE",
  "OE",
  "YO",
  "U",
  "WEO",
  "WE",
  "WI",
  "YU",
  "EU",
  "YI",
  "I",
];
const HANGUL_TAILS = [
  "",
  "G",
  "GG",
  "GS",
  "N",
  "NJ",
  "NH",
  "D",
  "L",
  "LG",
  "LM",
  "LB",
  "LS",
  "LT",
  "LP",
  "LH",
  "M",
  "B",
  "BS",
  "S",
  "SS",
  "NG",
  "J",
  "C",
  "K",
  "T",
  "P",
  "H",
];

function algorithmicName(codePoint: number): string | null {
  if (codePoint >= 0xac00 && codePoint <= 0xd7a3) {
    const offset = codePoint - 0xac00;
    const lead = Math.floor(offset / 588);
    const vowel = Math.floor((offset % 588) / 28);
    const tail = offset % 28;
    return `HANGUL SYLLABLE ${HANGUL_LEADS[lead]}${HANGUL_VOWELS[vowel]}${HANGUL_TAILS[tail]}`;
  }
  if (
    (codePoint >= 0x3400 && codePoint <= 0x4dbf) ||
    (codePoint >= 0x4e00 && codePoint <= 0x9fff) ||
    (codePoint >= 0x20000 && codePoint <= 0x2fa1f) ||
    (codePoint >= 0x30000 && codePoint <= 0x323af)
  ) {
    return `CJK UNIFIED IDEOGRAPH-${codePoint.toString(16).toUpperCase()}`;
  }
  return null;
}

export function describeCharactersWithNames(value: string, names: Record<string, string> | null) {
  return Array.from(value, (character) => {
    const codePoint = character.codePointAt(0) as number;
    const hex = codePoint.toString(16).toUpperCase();
    const script = scriptOf(codePoint);
    return {
      character,
      codePoint: `U+${hex.padStart(4, "0")}`,
      name:
        names?.[hex] ??
        algorithmicName(codePoint) ??
        (names ? "UNASSIGNED OR UNNAMED CHARACTER" : `${script} character`),
      script,
    };
  });
}
