"use client";

import Link from "next/link";
import { type FormEvent, useState } from "react";
import { Button } from "@/components/ui/button";
import { DataTable } from "@/components/ui/data-table";
import { Disclosure } from "@/components/ui/disclosure";
import { EmptyState } from "@/components/ui/empty-state";
import { NumberField } from "@/components/ui/number-field";
import { Panel } from "@/components/ui/panel";
import { type BadgeTone, Stats, StatusDot } from "@/components/ui/results";
import { StatusMessage } from "@/components/ui/status-message";
import { cx } from "@/components/ui/styles";
import { TextArea, TextField } from "@/components/ui/text-field";
import { type KdpBookTitleResult, reviewKdpBookTitle } from "@/lib/kdp/book-title";
import {
  checkKdpMetadata,
  KDP_KEYWORD_LIMIT,
  KDP_TITLE_SUBTITLE_LIMIT,
  type KdpMetadataFinding,
  type KdpMetadataValues,
} from "@/lib/kdp/metadata";

type Draft = {
  title: string;
  subtitle: string;
  series: string;
  seriesNumber: string;
  author: string;
  keywords: string;
  description: string;
  targets: string;
};

type Errors = Partial<Record<"title" | "subtitle" | "keywords" | "targets", string>>;

type Status = "pass" | "warn" | "fail";

type Check = { id: string; rule: string; value: string; status: Status; label: string };

type Shown = {
  draft: Draft;
  review: Extract<KdpBookTitleResult, { status: "reviewed" }>;
  values: KdpMetadataValues;
  checks: Check[];
};

const MOBILE_CUTOFF = 80;

const EMPTY: Draft = {
  title: "",
  subtitle: "",
  series: "",
  seriesNumber: "",
  author: "",
  keywords: "",
  description: "",
  targets: "",
};

const PRESET: Draft = {
  title: "The Quiet Harbor",
  subtitle: "A Cozy Cornish Village Mystery Novel",
  series: "Harbor Lane Mysteries",
  seriesNumber: "1",
  author: "Clara Penhallow",
  keywords: [
    "cozy mystery british village",
    "amateur sleuth bakery",
    "cornwall whodunit",
    "small town murder mystery",
    "clean mystery books for women",
    "amateur sleuth bakery",
    "",
  ].join("\n"),
  description:
    "<h4>A quiet harbor. A loud secret.</h4><p>When a fisherman vanishes from Polwenna, baker <b>Tamsin Rowe</b> starts asking the questions nobody else will.</p>",
  targets: "cozy mystery\ncornish village\namateur sleuth",
};

const TONE: Record<Status, BadgeTone> = { pass: "success", warn: "warning", fail: "danger" };

const plain = (value: string) =>
  value
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();

const count = (value: string) => Array.from(value).length;

const joinTitle = (title: string, subtitle: string) =>
  subtitle.trim() ? `${title.trim()}: ${subtitle.trim()}` : title.trim();

const uniqueMessages = (findings: readonly KdpMetadataFinding[]) => [
  ...new Set(findings.map((finding) => finding.message)),
];

function buildChecks(
  draft: Draft,
  review: Extract<KdpBookTitleResult, { status: "reviewed" }>,
  values: KdpMetadataValues,
  findings: readonly KdpMetadataFinding[],
): Check[] {
  const checks: Check[] = [];
  const titleFindings = findings.filter(
    (finding) => finding.field === "title" || finding.field === "subtitle",
  );

  const textProblems = [
    ...titleFindings.filter(
      (finding) => finding.code === "title-html" || finding.code === "subtitle-html",
    ),
    ...review.prompts.filter(
      (prompt) =>
        prompt.kind === "kdp-guidance" &&
        prompt.text !== "200 characters" &&
        prompt.field !== "both",
    ),
  ];
  checks.push({
    id: "text",
    rule: "Plain text, no HTML",
    value: textProblems.length ? "Remove tags or symbols-only text" : "Letters and numbers only",
    status: textProblems.length ? "fail" : "pass",
    label: textProblems.length ? "Fix" : "Pass",
  });

  checks.push({
    id: "length",
    rule: "Title + subtitle under 200",
    value: `${review.combinedCharacters} / ${KDP_TITLE_SUBTITLE_LIMIT} characters`,
    status:
      review.lengthState === "under"
        ? "pass"
        : review.lengthState === "ambiguous"
          ? "warn"
          : "fail",
    label:
      review.lengthState === "under"
        ? "Pass"
        : review.lengthState === "ambiguous"
          ? "Borderline"
          : "Too long",
  });

  const promo = titleFindings.filter(
    (finding) =>
      finding.code !== "title-html" &&
      finding.code !== "subtitle-html" &&
      finding.severity === "warning",
  );
  checks.push({
    id: "promo",
    rule: "No promo, price or contact text",
    value: promo.length
      ? uniqueMessages(promo).join(" ")
      : "No free, sale, #1, bestseller, prices or links",
    status: promo.length ? "warn" : "pass",
    label: promo.length ? "Review" : "Clean",
  });

  const wording = review.prompts.filter((prompt) => prompt.kind === "wording");
  checks.push({
    id: "wording",
    rule: "No repeated wording",
    value: wording.length
      ? wording.map((prompt) => `"${prompt.text}"`).join(", ")
      : "No repeats between title and subtitle",
    status: wording.length ? "warn" : "pass",
    label: wording.length ? `${wording.length} repeat${wording.length === 1 ? "" : "s"}` : "Pass",
  });

  if (draft.series.trim()) {
    const series = plain(draft.series);
    const inTitle = series !== "" && plain(`${draft.title} ${draft.subtitle}`).includes(series);
    checks.push({
      id: "series",
      rule: "Series in its own field",
      value: inTitle
        ? `"${draft.series.trim()}" is also in the title`
        : "Not repeated in the title",
      status: inTitle ? "warn" : "pass",
      label: inTitle ? "Overlap" : "Pass",
    });
  }

  const shown = count(joinTitle(draft.title, draft.subtitle));
  checks.push({
    id: "mobile",
    rule: `Mobile search (~${MOBILE_CUTOFF} chars)`,
    value:
      shown > MOBILE_CUTOFF
        ? `${shown} chars, cut after ${MOBILE_CUTOFF}`
        : `${shown} chars, shows in full`,
    status: shown > MOBILE_CUTOFF ? "warn" : "pass",
    label: shown > MOBILE_CUTOFF ? "Truncated" : "Pass",
  });

  for (const match of review.phraseMatches) {
    const found = match.status !== "not-found";
    checks.push({
      id: `phrase-${match.line}`,
      rule: `Target: "${match.phrase.trim()}"`,
      value: found
        ? match.status === "both"
          ? "In title and subtitle"
          : `In the ${match.status}`
        : "Not in title or subtitle",
      status: found ? "pass" : "warn",
      label: found ? "Covered" : "Missing",
    });
  }

  if (values.keywordCount > 0) {
    const keywordFindings = findings.filter((finding) => finding.field.startsWith("keyword-"));
    const errors = keywordFindings.filter((finding) => finding.severity === "error");
    checks.push({
      id: "keywords",
      rule: `Backend keywords (${values.keywordCount} / ${KDP_KEYWORD_LIMIT})`,
      value: keywordFindings.length
        ? keywordFindings
            .map((finding) => `Slot ${finding.field.slice(8)}: ${finding.message}`)
            .slice(0, 3)
            .join(" ")
        : "No duplicates or title repeats",
      status: errors.length ? "fail" : keywordFindings.length ? "warn" : "pass",
      label: errors.length
        ? "Fix"
        : keywordFindings.length
          ? `${keywordFindings.length} to review`
          : "Pass",
    });
  }

  if (draft.description.trim()) {
    const descriptionFindings = findings.filter((finding) => finding.field === "description");
    const errors = descriptionFindings.filter((finding) => finding.severity === "error");
    checks.push({
      id: "description",
      rule: "Description",
      value: descriptionFindings.length
        ? uniqueMessages(descriptionFindings).slice(0, 3).join(" ")
        : `${values.descriptionCharacters.toLocaleString("en-US")} / 4,000 characters, tags OK`,
      status: errors.length ? "fail" : descriptionFindings.length ? "warn" : "pass",
      label: errors.length ? "Fix" : descriptionFindings.length ? "Review" : "Pass",
    });
  }

  return checks;
}

function compute(draft: Draft): { shown: Shown } | { errors: Errors; openMore: boolean } {
  const errors: Errors = {};
  const keywordLines = draft.keywords.replace(/\r\n?/g, "\n").split("\n");
  while (keywordLines.length && !keywordLines[keywordLines.length - 1].trim()) keywordLines.pop();
  if (keywordLines.length > KDP_KEYWORD_LIMIT)
    errors.keywords = `KDP has ${KDP_KEYWORD_LIMIT} keyword boxes. Use one line per box, 7 lines max.`;

  const review = reviewKdpBookTitle({
    title: draft.title,
    subtitle: draft.subtitle,
    topic: "",
    intendedReader: "",
    targetPhrases: draft.targets,
  });
  if (review.status === "invalid") {
    errors.title = review.fieldErrors.title;
    errors.subtitle = review.fieldErrors.subtitle;
    errors.targets = review.fieldErrors.targetPhrases;
  }
  if (Object.values(errors).some(Boolean) || review.status !== "reviewed")
    return { errors, openMore: Boolean(errors.keywords || errors.targets) };

  const keywords = Array.from(
    { length: KDP_KEYWORD_LIMIT },
    (_, index) => keywordLines[index] ?? "",
  );
  const metadata = checkKdpMetadata({
    title: draft.title,
    subtitle: draft.subtitle,
    description: draft.description,
    keywords,
  });
  if (!metadata.values)
    return { errors: { keywords: "Use one line per keyword box." }, openMore: true };
  // The description is optional here, so an empty one isn't a finding.
  const findings = metadata.findings.filter((finding) => finding.code !== "description-empty");

  return {
    shown: {
      draft,
      review,
      values: metadata.values,
      checks: buildChecks(draft, review, metadata.values, findings),
    },
  };
}

export function KdpMetadataCheckerClient() {
  const [draft, setDraft] = useState<Draft>(EMPTY);
  const [errors, setErrors] = useState<Errors>({});
  const [shown, setShown] = useState<Shown | null>(null);
  const [stale, setStale] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);

  const dirty = Object.values(draft).some((value) => value.trim() !== "");

  function update(patch: Partial<Draft>) {
    setDraft((current) => ({ ...current, ...patch }));
    if (shown) setStale(true);
  }

  function run(next: Draft) {
    const outcome = compute(next);
    if ("errors" in outcome) {
      setErrors(outcome.errors);
      if (outcome.openMore) setMoreOpen(true);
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
    setMoreOpen(true);
    run(PRESET);
  }

  function reset() {
    setDraft(EMPTY);
    setErrors({});
    setShown(null);
    setStale(false);
    setMoreOpen(false);
  }

  const combined =
    count(draft.title) +
    count(draft.subtitle) +
    (draft.title.trim() && draft.subtitle.trim() ? 1 : 0);

  return (
    <div className="grid gap-10 border-t border-line pt-7 @3xl:grid-cols-[18.5rem_minmax(0,1fr)] @3xl:gap-10">
      <form
        className="flex min-w-0 flex-col gap-4 @3xl:border-r @3xl:border-line @3xl:pr-8"
        noValidate
        onSubmit={submit}
      >
        <TextField
          error={errors.title}
          label="Book title"
          onChange={(event) => update({ title: event.target.value })}
          placeholder="The Quiet Harbor"
          value={draft.title}
        />
        <TextField
          error={errors.subtitle}
          hint={`${combined} / ${KDP_TITLE_SUBTITLE_LIMIT} with the title`}
          label={
            <span>
              Subtitle <span className="font-normal text-faint">optional</span>
            </span>
          }
          onChange={(event) => update({ subtitle: event.target.value })}
          placeholder="A Cozy Cornish Village Mystery Novel"
          value={draft.subtitle}
        />
        <div className="grid grid-cols-[minmax(0,1fr)_4.5rem] gap-2.5">
          <TextField
            label={
              <span>
                Series <span className="font-normal text-faint">optional</span>
              </span>
            }
            onChange={(event) => update({ series: event.target.value })}
            placeholder="Harbor Lane Mysteries"
            value={draft.series}
          />
          <NumberField
            inputMode="numeric"
            label="Book #"
            onChange={(event) => update({ seriesNumber: event.target.value })}
            placeholder="1"
            value={draft.seriesNumber}
          />
        </div>
        <TextField
          label={
            <span>
              Author <span className="font-normal text-faint">optional</span>
            </span>
          }
          onChange={(event) => update({ author: event.target.value })}
          placeholder="Clara Penhallow"
          value={draft.author}
        />

        <Disclosure defaultOpen={moreOpen} title="Keywords, description & target phrases">
          <div className="flex flex-col gap-4">
            <TextArea
              error={errors.targets}
              hint="Up to 3, one per line. We check each is in your title or subtitle."
              label="Target search phrases"
              onChange={(event) => update({ targets: event.target.value })}
              placeholder="cozy mystery"
              rows={3}
              value={draft.targets}
            />
            <TextArea
              error={errors.keywords}
              hint="One line per KDP keyword box, 7 max."
              label="Backend keywords"
              mono
              onChange={(event) => update({ keywords: event.target.value })}
              placeholder="cozy mystery british village"
              rows={7}
              value={draft.keywords}
            />
            <TextArea
              hint="Plain text or KDP HTML."
              label="Book description"
              onChange={(event) => update({ description: event.target.value })}
              rows={5}
              value={draft.description}
            />
          </div>
        </Disclosure>

        <div className="flex items-center gap-2 pt-1">
          <Button className="flex-1" type="submit" variant="primary">
            Check metadata
          </Button>
          {dirty || shown ? (
            <Button onClick={reset} size="md" type="button" variant="ghost">
              Reset
            </Button>
          ) : null}
        </div>
      </form>

      <section aria-label="Metadata check result" className="min-w-0">
        {stale ? (
          <StatusMessage className="mb-4" tone="neutral">
            Inputs changed. Click Check metadata to update.
          </StatusMessage>
        ) : null}

        {!shown ? (
          <div className="py-6 @3xl:py-12">
            <EmptyState
              action={
                <Button onClick={tryPreset} size="sm" variant="secondary">
                  Try a cozy mystery listing
                </Button>
              }
              description="Title and subtitle length, repeated words, promo wording, mobile cutoff, plus keyword and description checks."
              title="Enter your book title"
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
  const { draft, review, checks } = shown;
  const passed = checks.filter((check) => check.status === "pass").length;
  const warnings = checks.filter((check) => check.status === "warn").length;
  const blockers = checks.filter((check) => check.status === "fail").length;
  const wording = review.prompts.filter((prompt) => prompt.kind === "wording");

  const full = joinTitle(draft.title, draft.subtitle);
  const chars = Array.from(full);
  const cut = chars.length > MOBILE_CUTOFF;
  const visible = cut ? `${chars.slice(0, MOBILE_CUTOFF).join("").trimEnd()}…` : full;
  const seriesLine = draft.series.trim()
    ? `${draft.seriesNumber.trim() ? `Book ${draft.seriesNumber.trim()} of ` : "Part of "}${draft.series.trim()}`
    : null;

  return (
    <div className={cx("flex flex-col gap-6 transition-opacity", stale && "opacity-60")}>
      <Stats
        items={[
          {
            label: "Title + subtitle",
            value: `${review.combinedCharacters} / ${KDP_TITLE_SUBTITLE_LIMIT}`,
            note: `${review.titleWords + review.subtitleWords} words`,
          },
          {
            label: "Checks passed",
            value: `${passed} / ${checks.length}`,
            note: wording.length
              ? `${wording.length} wording flag${wording.length === 1 ? "" : "s"}`
              : "No wording flags",
          },
          { label: "Warnings", value: warnings, note: "Worth a look" },
          {
            label: "Blockers",
            value: blockers,
            note: blockers ? "Fix before publishing" : "None found",
          },
        ]}
      />

      <Panel title="Amazon mobile search preview">
        <div className="flex flex-col gap-1">
          <p className="text-[0.9375rem] leading-snug font-semibold">{visible}</p>
          {seriesLine ? <p className="text-[0.8125rem] text-muted">{seriesLine}</p> : null}
          <p className="text-[0.8125rem] text-muted">
            {draft.author.trim() ? `by ${draft.author.trim()} · ` : ""}Paperback
          </p>
        </div>
        <p className="font-mono text-xs text-faint">
          {chars.length} chars ·{" "}
          {cut ? `cut after ~${MOBILE_CUTOFF}, full title on the book page` : "no cutoff"}
        </p>
      </Panel>

      <DataTable
        columns={[
          { key: "rule", label: "KDP check", value: (row: Check) => row.rule },
          {
            key: "value",
            label: "What we found",
            value: (row: Check) => row.value,
            hideBelow: "sm",
          },
          {
            key: "status",
            label: "Status",
            value: (row: Check) => row.status,
            render: (row: Check) => <StatusDot tone={TONE[row.status]}>{row.label}</StatusDot>,
          },
        ]}
        label="KDP metadata checks"
        rowKey={(row) => row.id}
        rows={checks}
      />

      {review.lengthState !== "under" ? (
        <StatusMessage tone={review.lengthState === "over" ? "danger" : "warning"}>
          {review.lengthState === "over"
            ? `Title and subtitle are ${review.combinedCharacters} characters. KDP wants them under 200 together.`
            : "Exactly 200 characters sits on KDP's boundary. Trim one character to be safe."}
        </StatusMessage>
      ) : null}

      <p className="text-[0.8125rem] text-muted">
        Next, pack your keywords into KDP's 7 boxes with the{" "}
        <Link
          className="underline decoration-line-strong underline-offset-4 hover:text-fg"
          href="/kdp-backend-keywords-builder"
        >
          backend keywords builder
        </Link>
        .
      </p>
    </div>
  );
}
