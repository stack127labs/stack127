"use client";

import { type FormEvent, useState } from "react";
import { ActionButton } from "@/components/ui/action-button";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/choices";
import { DataTable } from "@/components/ui/data-table";
import { Disclosure } from "@/components/ui/disclosure";
import { EmptyState } from "@/components/ui/empty-state";
import { ProgressBar } from "@/components/ui/meter";
import { type BadgeTone, Stats, StatusDot } from "@/components/ui/results";
import { StatusMessage } from "@/components/ui/status-message";
import { cx } from "@/components/ui/styles";
import { TextArea, TextField } from "@/components/ui/text-field";
import {
  buildKdpBackendKeywords,
  KDP_BACKEND_KEYWORD_DEFAULT_CAP,
  KDP_BACKEND_KEYWORD_FIELD_COUNT,
  type KdpBackendKeywordsFinding,
} from "@/lib/kdp/backend-keywords";

type Draft = { title: string; phrases: string; skipTitleWords: boolean; skipFlagged: boolean };

type Reason =
  | "title-words"
  | "in-title"
  | "kdp-wording"
  | "duplicate"
  | "no-letters"
  | "too-long"
  | "no-room";

type AuditRow = { id: string; phrase: string; reason: Reason; detail: string };

type Slot = { index: number; text: string; bytes: number; characters: number };

type KeywordSlots = {
  slots: Slot[];
  placed: number;
  totalBytes: number;
  audit: AuditRow[];
  notes: readonly KdpBackendKeywordsFinding[];
};

const SLOT_CAP = KDP_BACKEND_KEYWORD_DEFAULT_CAP;
const TOTAL_CAP = SLOT_CAP * KDP_BACKEND_KEYWORD_FIELD_COUNT;

const EMPTY: Draft = { title: "", phrases: "", skipTitleWords: true, skipFlagged: true };

const PRESET: Draft = {
  title: "Cozy Mystery in Cornwall",
  phrases: [
    "british village whodunit",
    "amateur sleuth bakery shop",
    "small town tea room detective",
    "bestseller cozy mystery novel",
    "clean murder mystery book club",
    "seaside cottage cat sleuth",
    "British village whodunit",
    "cornish cozy mystery",
  ].join("\n"),
  skipTitleWords: true,
  skipFlagged: true,
};

const REASONS: Record<Reason, { label: string; tone: BadgeTone }> = {
  "title-words": { label: "Trimmed", tone: "neutral" },
  "in-title": { label: "Already in title", tone: "neutral" },
  "kdp-wording": { label: "KDP wording", tone: "warning" },
  duplicate: { label: "Duplicate", tone: "neutral" },
  "no-letters": { label: "No letters", tone: "warning" },
  "too-long": { label: "Over 50", tone: "warning" },
  "no-room": { label: "No room", tone: "warning" },
};

// Small joining words stay in a phrase even when the title has them.
const KEEP = new Set([
  "a",
  "an",
  "and",
  "the",
  "of",
  "in",
  "on",
  "for",
  "to",
  "with",
  "or",
  "at",
  "by",
]);

const bytesOf = (value: string) => new TextEncoder().encode(value).length;
const wordKey = (word: string) =>
  (
    word
      .normalize("NFKC")
      .toLowerCase()
      .match(/[\p{L}\p{N}]+/gu) ?? []
  ).join("");

function buildSlots(draft: Draft): { slots: KeywordSlots } | { error: string } {
  const titleWords = new Set(
    (
      draft.title
        .normalize("NFKC")
        .toLowerCase()
        .match(/[\p{L}\p{N}]+/gu) ?? []
    ).filter((word) => !KEEP.has(word)),
  );
  const audit: AuditRow[] = [];
  const lines: string[] = [];

  for (const raw of draft.phrases.split(/[\n\r,]+/u)) {
    const phrase = raw.trim().replace(/\s+/gu, " ");
    if (!phrase) continue;
    if (!draft.skipTitleWords || titleWords.size === 0) {
      lines.push(phrase);
      continue;
    }
    const kept: string[] = [];
    const removed: string[] = [];
    for (const word of phrase.split(" ")) {
      const key = wordKey(word);
      if (key && !KEEP.has(key) && titleWords.has(key)) removed.push(word);
      else kept.push(word);
    }
    const left = kept.join(" ");
    if (!removed.length) lines.push(phrase);
    else if (!wordKey(left) || kept.every((word) => KEEP.has(wordKey(word)))) {
      audit.push({
        id: `t${audit.length}`,
        phrase,
        reason: "in-title",
        detail: "Every word is already in your title.",
      });
    } else {
      audit.push({
        id: `t${audit.length}`,
        phrase,
        reason: "title-words",
        detail: `Kept "${left}", removed ${removed.join(", ")}`,
      });
      lines.push(left);
    }
  }

  if (!lines.length)
    return {
      error: audit.length
        ? "Every phrase is already in your title. Add new phrases."
        : "Add at least one keyword phrase.",
    };

  const run = (candidates: string[]) =>
    buildKdpBackendKeywords({
      candidatePhrases: candidates.join("\n"),
      planningCapText: String(SLOT_CAP),
      title: draft.title,
      subtitle: "",
      categories: "",
    });

  let candidates = lines;
  let result = run(candidates);
  if (result.status === "invalid")
    return { error: result.fieldErrors.candidatePhrases ?? "Check your phrases and try again." };

  if (draft.skipFlagged && result.kdpFindings.length) {
    const flagged = new Map<number, string>();
    for (const finding of result.kdpFindings)
      if (!flagged.has(finding.line)) flagged.set(finding.line, finding.message);
    for (const [line, message] of flagged)
      audit.push({
        id: `k${line}`,
        phrase: candidates[line - 1],
        reason: "kdp-wording",
        detail: message.includes("HTML")
          ? "Has HTML tags, which KDP says to avoid."
          : message.includes("quotation")
            ? "Has quotation marks, which KDP says to avoid."
            : "Uses free, sale, #1, bestseller, latest, KDP or Kindle Unlimited.",
      });
    candidates = candidates.map((phrase, index) => (flagged.has(index + 1) ? "" : phrase));
    result = run(candidates);
    if (result.status === "invalid")
      return { error: "Every phrase was left out for KDP wording. Add other phrases." };
  }

  for (const duplicate of result.duplicates)
    audit.push({
      id: `d${duplicate.line}`,
      phrase: duplicate.phrase.trim(),
      reason: "duplicate",
      detail: `Same as "${candidates[duplicate.firstLine - 1]}"`,
    });
  for (const edit of result.needsEdit)
    audit.push({
      id: `e${edit.line}`,
      phrase: edit.phrase.trim(),
      reason: "no-letters",
      detail: "Punctuation only.",
    });
  for (const item of result.unplaced)
    audit.push({
      id: `u${item.line}`,
      phrase: item.phrase,
      reason: item.reason === "over-cap" ? "too-long" : "no-room",
      detail:
        item.reason === "over-cap"
          ? `${item.characters} characters won't fit one box. Shorten it.`
          : "All 7 boxes are full. Cut weaker phrases.",
    });

  const slots = result.fields.map((field) => ({
    index: field.index,
    text: field.text,
    bytes: bytesOf(field.text),
    characters: field.characters,
  }));
  return {
    slots: {
      slots,
      placed: result.placedCount,
      totalBytes: slots.reduce((sum, slot) => sum + slot.bytes, 0),
      audit,
      notes: draft.skipFlagged
        ? result.localFindings
        : [...result.kdpFindings, ...result.localFindings],
    },
  };
}

export function KdpBackendKeywordsBuilderClient() {
  const [draft, setDraft] = useState<Draft>(EMPTY);
  const [error, setError] = useState<string | undefined>();
  const [shown, setShown] = useState<KeywordSlots | null>(null);
  const [stale, setStale] = useState(false);

  const dirty = Boolean(draft.title.trim() || draft.phrases.trim());

  function update(patch: Partial<Draft>) {
    setDraft((current) => ({ ...current, ...patch }));
    if (shown) setStale(true);
  }

  function run(next: Draft) {
    const outcome = buildSlots(next);
    if ("error" in outcome) {
      setError(outcome.error);
      return;
    }
    setError(undefined);
    setShown(outcome.slots);
    setStale(false);
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    run(draft);
  }

  function tryPreset() {
    setDraft(PRESET);
    run(PRESET);
  }

  function reset() {
    setDraft(EMPTY);
    setError(undefined);
    setShown(null);
    setStale(false);
  }

  return (
    <div className="grid gap-10 border-t border-line pt-7 @3xl:grid-cols-[18.5rem_minmax(0,1fr)] @3xl:gap-10">
      <form
        className="flex min-w-0 flex-col gap-4 @3xl:border-r @3xl:border-line @3xl:pr-8"
        noValidate
        onSubmit={submit}
      >
        <TextField
          label={
            <span>
              Title & subtitle <span className="font-normal text-faint">optional</span>
            </span>
          }
          onChange={(event) => update({ title: event.target.value })}
          placeholder="Cozy Mystery in Cornwall"
          value={draft.title}
        />
        <TextArea
          error={error}
          hint="One phrase per line, or comma separated."
          label="Keyword phrases"
          mono
          onChange={(event) => update({ phrases: event.target.value })}
          placeholder={"british village whodunit\namateur sleuth bakery shop"}
          rows={9}
          value={draft.phrases}
        />
        <Switch
          checked={draft.skipTitleWords}
          label="Remove words already in title"
          onChange={(event) => update({ skipTitleWords: event.target.checked })}
        />
        <Switch
          checked={draft.skipFlagged}
          label="Leave out KDP-flagged wording"
          onChange={(event) => update({ skipFlagged: event.target.checked })}
        />

        <div className="flex items-center gap-2 pt-1">
          <Button className="flex-1" type="submit" variant="primary">
            Build keyword boxes
          </Button>
          {dirty || shown ? (
            <Button onClick={reset} size="md" type="button" variant="ghost">
              Reset
            </Button>
          ) : null}
        </div>
      </form>

      <section aria-label="Keyword boxes" className="min-w-0">
        {stale ? (
          <StatusMessage className="mb-4" tone="neutral">
            Inputs changed. Click Build keyword boxes to update.
          </StatusMessage>
        ) : null}

        {!shown ? (
          <div className="py-6 @3xl:py-12">
            <EmptyState
              action={
                <Button onClick={tryPreset} size="sm" variant="secondary">
                  Try 8 cozy mystery phrases
                </Button>
              }
              description="Your phrases packed into KDP's 7 boxes, up to 50 characters each, with title words, duplicates and risky wording taken out."
              title="Paste your keyword research"
            />
          </div>
        ) : (
          <Result shown={shown} stale={stale} />
        )}
      </section>
    </div>
  );
}

function Result({ shown, stale }: { shown: KeywordSlots; stale: boolean }) {
  const used = shown.slots.filter((slot) => slot.text).length;
  const totalChars = shown.slots.reduce((sum, slot) => sum + slot.characters, 0);
  const dropped = shown.audit.filter((row) => row.reason !== "title-words");
  const overBytes = shown.slots.filter((slot) => slot.bytes > SLOT_CAP);

  return (
    <div className={cx("flex flex-col gap-6 transition-opacity", stale && "opacity-60")}>
      <Stats
        items={[
          {
            label: "Boxes used",
            value: `${used} / ${KDP_BACKEND_KEYWORD_FIELD_COUNT}`,
            note: `${KDP_BACKEND_KEYWORD_FIELD_COUNT - used} empty`,
          },
          {
            label: "Characters packed",
            value: `${totalChars} / ${TOTAL_CAP}`,
            note:
              shown.totalBytes === totalChars
                ? "Spaces included"
                : `${shown.totalBytes} UTF-8 bytes`,
          },
          { label: "Phrases kept", value: shown.placed, note: "Placed in a box" },
          {
            label: "Left out",
            value: dropped.length,
            note: dropped.length ? "See the audit below" : "Nothing dropped",
          },
        ]}
      />

      {overBytes.length ? (
        <StatusMessage tone="neutral">
          Note: Box {overBytes.map((slot) => slot.index).join(", ")}{" "}
          {overBytes.length === 1 ? "fits" : "fit"} the 50-character limit but{" "}
          {overBytes.length === 1 ? "exceeds" : "exceed"} 50 UTF-8 bytes because of accented or
          non-Latin characters. Test in KDP if you see a length warning there.
        </StatusMessage>
      ) : null}

      <ol
        aria-label="KDP keyword boxes"
        className="flex flex-col divide-y divide-line border-y border-line"
      >
        {shown.slots.map((slot) => (
          <li className="flex items-center gap-4 py-3" key={slot.index}>
            <div className="min-w-0 flex-1">
              <ProgressBar
                label={
                  <span className="flex min-w-0 gap-2">
                    <span className="shrink-0 text-muted">Box {slot.index}</span>
                    {slot.text ? (
                      <span className="min-w-0 font-mono break-words text-fg">{slot.text}</span>
                    ) : (
                      <span className="text-faint">Empty</span>
                    )}
                  </span>
                }
                max={SLOT_CAP}
                tone={slot.characters >= SLOT_CAP - 5 ? "success" : "accent"}
                value={Math.min(slot.characters, SLOT_CAP)}
                valueText={`${slot.characters} / ${SLOT_CAP}`}
              />
            </div>
            <ActionButton disabled={!slot.text} kind="copy" text={slot.text} />
          </li>
        ))}
      </ol>

      {shown.audit.length ? (
        <DataTable
          columns={[
            { key: "phrase", label: "Phrase", value: (row: AuditRow) => row.phrase },
            {
              key: "reason",
              label: "Why",
              value: (row: AuditRow) => REASONS[row.reason].label,
              render: (row: AuditRow) => (
                <StatusDot tone={REASONS[row.reason].tone}>{REASONS[row.reason].label}</StatusDot>
              ),
            },
            {
              key: "detail",
              label: "Detail",
              value: (row: AuditRow) => row.detail,
              hideBelow: "md",
            },
          ]}
          label="Trimmed and left-out phrases"
          rowKey={(row) => row.id}
          rows={shown.audit}
        />
      ) : (
        <StatusMessage tone="success">
          Every phrase fit as written. Nothing trimmed or left out.
        </StatusMessage>
      )}

      {shown.notes.length ? (
        <Disclosure title={`Review notes (${shown.notes.length})`}>
          <ul className="flex flex-col gap-2 text-[0.8125rem] text-muted">
            {shown.notes.map((note, index) => (
              <li key={`${note.line}-${index}`}>
                <span className="font-mono text-fg">{note.phrase}</span> · {note.message}
              </li>
            ))}
          </ul>
        </Disclosure>
      ) : null}

      <div className="flex flex-wrap items-center gap-3">
        <ActionButton
          kind="copy"
          label="Copy all 7 boxes"
          text={shown.slots.map((slot) => slot.text).join("\n")}
          variant="ghost"
        />
      </div>
    </div>
  );
}
