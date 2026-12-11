"use client";

import Link from "next/link";
import { type FormEvent, useState } from "react";
import { ActionButton } from "@/components/ui/action-button";
import { Button } from "@/components/ui/button";
import { ChoiceGroup } from "@/components/ui/choices";
import { DataTable } from "@/components/ui/data-table";
import { Disclosure } from "@/components/ui/disclosure";
import { EmptyState } from "@/components/ui/empty-state";
import { NumberField } from "@/components/ui/number-field";
import { Badge, PrimaryResult, Stats } from "@/components/ui/results";
import { Select } from "@/components/ui/select";
import { StatusMessage } from "@/components/ui/status-message";
import { cx } from "@/components/ui/styles";
import { estimateKdpPageCount, type KdpPageCountValues } from "@/lib/kdp/page-count";
import {
  formatKdpMoney,
  getKdpPrintCost,
  getKdpPrintFloorCents,
  getKdpPrintingCostCents,
  getKdpPrintingCostHundredthCents,
} from "@/lib/kdp/royalty";
import {
  findKdpTrim,
  getKdpInsideMarginInches,
  getKdpPageLimit,
  getKdpSpineCoefficient,
  getKdpTrimOptions,
  type KdpPaper,
} from "@/lib/kdp/specs";

type Typography = "compact" | "standard" | "airy";

/** Serif body text. Each preset sets size, leading and the outer margins. */
const TYPOGRAPHY: Record<
  Typography,
  { label: string; fontSize: number; lineSpacing: number; outside: number; topBottom: number }
> = {
  compact: { label: "Compact", fontSize: 10.5, lineSpacing: 1.2, outside: 0.5, topBottom: 0.625 },
  standard: { label: "Standard", fontSize: 11, lineSpacing: 1.35, outside: 0.625, topBottom: 0.75 },
  airy: { label: "Airy", fontSize: 12, lineSpacing: 1.5, outside: 0.75, topBottom: 0.875 },
};

const COMPARE_TRIMS = ["5x8", "5.5x8.5", "6x9"];

const TRIMS = getKdpTrimOptions("paperback").map((trim) => ({
  value: trim.id,
  label: trim.label,
}));

type Draft = {
  words: string;
  trimId: string;
  typography: Typography;
  paper: Extract<KdpPaper, "white" | "cream">;
  chapters: string;
  front: string;
  back: string;
};

type Errors = Partial<Record<"words" | "chapters" | "front" | "back", string>>;

type TrimRow = {
  trimId: string;
  label: string;
  selected: boolean;
  values: KdpPageCountValues;
  pages: number;
  spineInches: number;
  costCents: number;
  minPriceCents: number;
  inRange: boolean;
};

type Shown = { draft: Draft; primary: TrimRow; rows: TrimRow[]; words: number };

const EMPTY: Draft = {
  words: "",
  trimId: "6x9",
  typography: "standard",
  paper: "cream",
  chapters: "",
  front: "",
  back: "",
};

const PRESET: Draft = {
  words: "80000",
  trimId: "6x9",
  typography: "standard",
  paper: "cream",
  chapters: "24",
  front: "6",
  back: "4",
};

function whole(raw: string, max: number): number | null {
  const value = raw.trim().replace(/,/g, "");
  if (!value) return 0;
  if (!/^\d+$/.test(value)) return null;
  const parsed = Number(value);
  return parsed <= max ? parsed : null;
}

/** Run the engine, raising the gutter to KDP's guidance for the page count it lands on. */
function estimateTrim(draft: Draft, trimId: string, words: number, extra: number[]) {
  const type = TYPOGRAPHY[draft.typography];
  const [chapters, front, back] = extra;
  let inside = 0.375;
  let values: KdpPageCountValues | null = null;
  for (let pass = 0; pass < 5; pass += 1) {
    const result = estimateKdpPageCount({
      words,
      trimId,
      font: "serif",
      fontSize: type.fontSize,
      lineSpacing: type.lineSpacing,
      insideMargin: inside,
      outsideMargin: type.outside,
      topBottomMargin: type.topBottom,
      chapterCount: chapters,
      imagePages: 0,
      frontMatterPages: front,
      backMatterPages: back,
    });
    if (!result.values) return null;
    values = result.values;
    const needed = getKdpInsideMarginInches(values.totalPages.max);
    if (needed <= inside) break;
    inside = needed;
  }
  if (!values) return null;
  const trim = findKdpTrim(trimId);
  const pages = Math.max(24, values.rangeMidpoint + (values.rangeMidpoint % 2));
  const cost = getKdpPrintCost("paperback", trimId, pages, "black-white", draft.paper);
  if (!trim || !cost) return null;
  const costCents = getKdpPrintingCostCents(cost, pages);
  const limit = getKdpPageLimit(trimId, "paperback", "black-white", draft.paper);
  return {
    trimId,
    label: trim.label,
    selected: trimId === draft.trimId,
    values,
    pages,
    spineInches: pages * getKdpSpineCoefficient("black-white", draft.paper),
    costCents,
    minPriceCents: getKdpPrintFloorCents(costCents, getKdpPrintingCostHundredthCents(cost, pages)),
    inRange: limit ? pages >= limit.min && pages <= limit.max : false,
  } satisfies TrimRow;
}

function compute(draft: Draft): { shown: Shown } | { errors: Errors } {
  const errors: Errors = {};
  const words = whole(draft.words, 2_000_000);
  if (!draft.words.trim()) errors.words = "Enter your word count, like 80000.";
  else if (words === null || words < 1) errors.words = "Use a whole number up to 2,000,000.";
  const chapters = whole(draft.chapters, 500);
  const front = whole(draft.front, 200);
  const back = whole(draft.back, 200);
  if (chapters === null) errors.chapters = "0 to 500.";
  if (front === null) errors.front = "0 to 200.";
  if (back === null) errors.back = "0 to 200.";
  if (Object.keys(errors).length || words === null) return { errors };
  const extra = [chapters ?? 0, front ?? 0, back ?? 0];
  const trimIds = COMPARE_TRIMS.includes(draft.trimId)
    ? COMPARE_TRIMS
    : [...COMPARE_TRIMS, draft.trimId];
  const rows = trimIds
    .map((trimId) => estimateTrim(draft, trimId, words, extra))
    .filter((row): row is TrimRow => row !== null);
  const primary = rows.find((row) => row.selected);
  if (!primary) return { errors: { words: "Could not estimate this trim. Try another size." } };
  return { shown: { draft, primary, rows, words } };
}

const inch = (value: number) => `${value.toFixed(3)} in`;
const num = (value: number) => value.toLocaleString("en-US");

export function KdpPageCountClient() {
  const [draft, setDraft] = useState<Draft>(EMPTY);
  const [errors, setErrors] = useState<Errors>({});
  const [shown, setShown] = useState<Shown | null>(null);
  const [stale, setStale] = useState(false);

  const dirty = JSON.stringify(draft) !== JSON.stringify(EMPTY);

  function update(patch: Partial<Draft>) {
    setDraft((current) => ({ ...current, ...patch }));
    if (shown) setStale(true);
  }

  function run(next: Draft) {
    const outcome = compute(next);
    if ("errors" in outcome) {
      setErrors(outcome.errors);
      return;
    }
    setErrors({});
    setShown(outcome.shown);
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
    setErrors({});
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
        <NumberField
          error={errors.words}
          inputMode="numeric"
          label="Word count"
          onChange={(event) => update({ words: event.target.value })}
          placeholder="80000"
          unit="words"
          value={draft.words}
        />
        <Select
          className="w-full"
          label="Trim size"
          onChange={(value) => {
            if (value) update({ trimId: value });
          }}
          options={TRIMS}
          value={draft.trimId}
        />
        <ChoiceGroup
          choices={(Object.keys(TYPOGRAPHY) as Typography[]).map((key) => ({
            value: key,
            label: TYPOGRAPHY[key].label,
          }))}
          className="[&>div]:w-full"
          hint={`${TYPOGRAPHY[draft.typography].fontSize} pt serif, ${TYPOGRAPHY[draft.typography].lineSpacing} line spacing`}
          label="Typography"
          look="segmented"
          onChange={(value) => {
            if (value === "compact" || value === "standard" || value === "airy")
              update({ typography: value });
          }}
          value={draft.typography}
        />
        <Disclosure title="Chapters, extra pages and paper">
          <div className="flex flex-col gap-3">
            <NumberField
              error={errors.chapters}
              inputMode="numeric"
              label="Chapters"
              onChange={(event) => update({ chapters: event.target.value })}
              placeholder="24"
              value={draft.chapters}
            />
            <div className="grid grid-cols-2 gap-2.5">
              <NumberField
                error={errors.front}
                inputMode="numeric"
                label="Front matter"
                onChange={(event) => update({ front: event.target.value })}
                placeholder="6"
                unit="pp"
                value={draft.front}
              />
              <NumberField
                error={errors.back}
                inputMode="numeric"
                label="Back matter"
                onChange={(event) => update({ back: event.target.value })}
                placeholder="4"
                unit="pp"
                value={draft.back}
              />
            </div>
            <ChoiceGroup
              choices={[
                { value: "cream", label: "Cream" },
                { value: "white", label: "White" },
              ]}
              className="[&>div]:w-full"
              label="Paper"
              look="segmented"
              onChange={(value) => {
                if (value === "cream" || value === "white") update({ paper: value });
              }}
              value={draft.paper}
            />
          </div>
        </Disclosure>

        <div className="flex items-center gap-2 pt-1">
          <Button className="flex-1" type="submit" variant="primary">
            Estimate pages
          </Button>
          {dirty || shown ? (
            <Button onClick={reset} size="md" type="button" variant="ghost">
              Reset
            </Button>
          ) : null}
        </div>
      </form>

      <section aria-label="Page count result" className="min-w-0">
        {stale ? (
          <StatusMessage className="mb-4" tone="neutral">
            Inputs changed. Click Estimate pages to update.
          </StatusMessage>
        ) : null}

        {!shown ? (
          <div className="py-6 @3xl:py-12">
            <EmptyState
              action={
                <Button onClick={tryPreset} size="sm" variant="secondary">
                  Try an 80,000-word novel
                </Button>
              }
              description="Print pages, spine width and print cost, with 5 × 8, 5.5 × 8.5 and 6 × 9 side by side."
              title="Enter your manuscript's word count"
            />
          </div>
        ) : (
          <Result shown={shown} stale={stale} />
        )}
      </section>
    </div>
  );
}

function Result({ shown, stale }: { shown: Shown; stale: boolean }) {
  const { draft, primary, rows, words } = shown;
  const { values } = primary;
  const paperName = draft.paper === "cream" ? "Cream" : "White";
  const cheapest = rows.reduce((low, row) => (row.costCents < low.costCents ? row : low), rows[0]);
  const saving = primary.costCents - cheapest.costCents;
  const setupHref = `/kdp-book-setup-calculator?trim=${encodeURIComponent(primary.trimId)}&pages=${primary.pages}&binding=paperback&paper=${draft.paper}`;

  const summary = [
    `${num(words)} words · ${primary.label} · ${TYPOGRAPHY[draft.typography].label} typography`,
    `Estimated: ${primary.pages} pages (range ${values.totalPages.min} to ${values.totalPages.max})`,
    `Spine (${paperName}): ${inch(primary.spineInches)}`,
    `B&W print cost: ${formatKdpMoney(primary.costCents)} · minimum list price ${formatKdpMoney(primary.minPriceCents)}`,
    ...rows
      .filter((row) => !row.selected)
      .map(
        (row) =>
          `${row.label}: ${row.pages} pages, ${formatKdpMoney(row.costCents)} print, ${inch(row.spineInches)} spine`,
      ),
  ].join("\n");

  return (
    <div className={cx("flex flex-col gap-6 transition-opacity", stale && "opacity-60")}>
      <PrimaryResult
        label={`Estimated print length · ${primary.label}`}
        lead={`Likely range ${values.totalPages.min} to ${values.totalPages.max} pages, with ${values.addedPages.total} pages of chapter starts and matter.`}
        tone="accent"
        unit="pages"
        value={num(primary.pages)}
      />

      <Stats
        items={[
          {
            label: "Words per page",
            value: `${num(values.wordsPerPage.low)}–${num(values.wordsPerPage.high)}`,
            note: `${values.capacity.linesPerPage} lines × ${values.capacity.charactersPerLine} characters`,
          },
          {
            label: `Spine · ${paperName}`,
            value: inch(primary.spineInches),
            note: `${(primary.spineInches * 25.4).toFixed(1)} mm`,
          },
          {
            label: "B&W print cost",
            value: formatKdpMoney(primary.costCents),
            note: `Min list ${formatKdpMoney(primary.minPriceCents)}`,
          },
          {
            label: "Gutter",
            value: inch(getKdpInsideMarginInches(primary.pages)),
            note: "Inside margin for this length",
          },
        ]}
      />

      {!primary.inRange ? (
        <StatusMessage tone="warning">
          {primary.pages} pages is outside KDP's paperback range for {primary.label} on{" "}
          {paperName.toLowerCase()} paper.
        </StatusMessage>
      ) : null}

      <DataTable
        columns={[
          {
            key: "trim",
            label: "Trim",
            render: (row: TrimRow) => (
              <span className="inline-flex items-center gap-2">
                {row.label}
                {row.selected ? <Badge tone="accent">Selected</Badge> : null}
              </span>
            ),
            value: (row: TrimRow) => row.label,
          },
          {
            key: "pages",
            label: "Pages",
            type: "number",
            value: (row: TrimRow) => row.pages,
          },
          {
            key: "range",
            label: "Range",
            value: (row: TrimRow) => `${row.values.totalPages.min}–${row.values.totalPages.max}`,
            hideBelow: "md",
          },
          {
            key: "spine",
            label: "Spine",
            type: "number",
            value: (row: TrimRow) => row.spineInches,
            format: (value) => `${value.toFixed(3)} in`,
            hideBelow: "sm",
          },
          {
            key: "cost",
            label: "Print cost",
            type: "number",
            value: (row: TrimRow) => row.costCents,
            format: formatKdpMoney,
          },
          {
            key: "min",
            label: "Min price",
            type: "number",
            value: (row: TrimRow) => row.minPriceCents,
            format: formatKdpMoney,
            hideBelow: "sm",
          },
        ]}
        label="Page count, spine and print cost by trim size"
        rowKey={(row) => row.trimId}
        rows={rows}
      />

      {saving > 0 ? (
        <p className="text-[0.8125rem] text-muted">
          {cheapest.label} prints {formatKdpMoney(saving)} cheaper per copy than {primary.label}.
        </p>
      ) : null}

      <div className="flex flex-wrap items-center justify-between gap-3 text-[0.8125rem]">
        <ActionButton kind="copy" label="Copy summary" text={summary} variant="ghost" />
        <span className="flex flex-wrap gap-4">
          <Link
            className="text-muted underline decoration-line-strong underline-offset-4 hover:text-fg"
            href={setupHref}
          >
            Open in book setup →
          </Link>
          <Link
            className="text-muted underline decoration-line-strong underline-offset-4 hover:text-fg"
            href="/kdp-royalty-calculator"
          >
            Check royalties →
          </Link>
        </span>
      </div>

      <p className="text-xs text-faint">
        A modelled range. Real page counts move with your font, scene breaks, images and layout.
      </p>
    </div>
  );
}
