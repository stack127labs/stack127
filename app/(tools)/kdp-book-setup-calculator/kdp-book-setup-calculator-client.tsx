"use client";

import Link from "next/link";
import { type FormEvent, useEffect, useState } from "react";
import { ActionButton } from "@/components/ui/action-button";
import { BlueprintFrame } from "@/components/ui/blueprint";
import { Button } from "@/components/ui/button";
import { ChoiceGroup, Switch } from "@/components/ui/choices";
import { EmptyState } from "@/components/ui/empty-state";
import { NumberField } from "@/components/ui/number-field";
import { DetailList, Stats } from "@/components/ui/results";
import { Select } from "@/components/ui/select";
import { StatusMessage } from "@/components/ui/status-message";
import { cx } from "@/components/ui/styles";
import { calculateKdpSetup, type KdpIssue, type KdpSetupValues } from "@/lib/kdp/setup";
import {
  findKdpTrim,
  getKdpInteriorOptions,
  getKdpPaperOptions,
  getKdpTrimOptions,
  type KdpBinding,
  type KdpDirection,
  type KdpInterior,
  type KdpPaper,
} from "@/lib/kdp/specs";

type PaperId = "white" | "cream" | "groundwood" | "standard-color" | "premium-color";

const PAPERS: { value: PaperId; label: string; interior: KdpInterior; paper: KdpPaper }[] = [
  { value: "white", label: "White paper · black ink", interior: "black-white", paper: "white" },
  { value: "cream", label: "Cream paper · black ink", interior: "black-white", paper: "cream" },
  {
    value: "groundwood",
    label: "Groundwood · black ink",
    interior: "black-white",
    paper: "groundwood",
  },
  {
    value: "standard-color",
    label: "Standard color · white paper",
    interior: "standard-color",
    paper: "white",
  },
  {
    value: "premium-color",
    label: "Premium color · white paper",
    interior: "premium-color",
    paper: "white",
  },
];

const SPINE_TEXT_MIN_PAGES = 80;
const SPINE_SAFE_INSET = 0.0625;
const COVER_SAFE_INSET = 0.125;
const BARCODE = { width: 2, height: 1.2, inset: 0.25 };

type Draft = {
  binding: KdpBinding;
  trimId: string;
  paper: PaperId;
  pages: string;
  bleed: boolean;
  direction: KdpDirection;
};

type Shown = { values: KdpSetupValues; issues: readonly KdpIssue[] };

const EMPTY: Draft = {
  binding: "paperback",
  trimId: "6x9",
  paper: "cream",
  pages: "",
  bleed: false,
  direction: "ltr",
};

const PRESET: Draft = {
  binding: "paperback",
  trimId: "6x9",
  paper: "cream",
  pages: "280",
  bleed: true,
  direction: "ltr",
};

function papersFor(binding: KdpBinding) {
  return PAPERS.filter(
    (item) =>
      getKdpInteriorOptions(binding).includes(item.interior) &&
      getKdpPaperOptions(binding, item.interior).includes(item.paper),
  );
}

function isPaperId(value: string | null): value is PaperId {
  return PAPERS.some((item) => item.value === value);
}

/** Keep trim and paper valid when the binding changes. */
function fit(draft: Draft): Draft {
  const trims = getKdpTrimOptions(draft.binding);
  const trimId = trims.some((trim) => trim.id === draft.trimId) ? draft.trimId : "6x9";
  const paper = papersFor(draft.binding).some((item) => item.value === draft.paper)
    ? draft.paper
    : "white";
  return { ...draft, trimId, paper };
}

const inch = (value: number, digits = 3) => `${value.toFixed(digits)} in`;
const mm = (inches: number) => `${(inches * 25.4).toFixed(1)} mm`;
const px = (value: number) => value.toLocaleString("en-US");

type Problem = { field: "pages" | "setup"; message: string };

function compute(draft: Draft): { shown: Shown } | { error: Problem } {
  const pages = draft.pages.trim();
  if (!/^\d+$/.test(pages))
    return { error: { field: "pages", message: "Enter a whole page count, like 280." } };
  const paper = PAPERS.find((item) => item.value === draft.paper) ?? PAPERS[0];
  const result = calculateKdpSetup({
    binding: draft.binding,
    trimId: draft.trimId,
    pageCount: Number(pages),
    interior: paper.interior,
    paper: paper.paper,
    bleed: draft.bleed,
    direction: draft.direction,
    units: "in",
    dpi: 300,
  });
  if (result.status === "invalid" || !result.values) {
    const first = result.issues.find((item) => item.severity === "error");
    return {
      error: {
        field: first?.field === "pageCount" ? "pages" : "setup",
        message: first?.message ?? "Check the inputs and try again.",
      },
    };
  }
  return { shown: { values: result.values, issues: result.issues } };
}

export function KdpBookSetupClient() {
  const [draft, setDraft] = useState<Draft>(EMPTY);
  const [error, setError] = useState<Problem | null>(null);
  const [shown, setShown] = useState<Shown | null>(null);
  const [stale, setStale] = useState(false);

  const trims = getKdpTrimOptions(draft.binding).map((trim) => ({
    value: trim.id,
    label: trim.label,
  }));
  const papers = papersFor(draft.binding).map(({ value, label }) => ({ value, label }));
  const dirty = draft.pages.trim() !== "" || JSON.stringify(draft) !== JSON.stringify(EMPTY);

  function update(patch: Partial<Draft>) {
    setDraft((current) => fit({ ...current, ...patch }));
    if (shown) setStale(true);
  }

  function run(next: Draft) {
    const outcome = compute(next);
    if ("error" in outcome) {
      setError(outcome.error);
      return;
    }
    setError(null);
    setShown(outcome.shown);
    setStale(false);
  }

  // Handoff from the page count estimator: ?trim=6x9&pages=290&binding=paperback&paper=cream
  useEffect(() => {
    const params = new URL(window.location.href).searchParams;
    const pages = params.get("pages");
    if (!pages || !/^\d+$/.test(pages)) return;
    const binding = params.get("binding") === "hardcover" ? "hardcover" : "paperback";
    const trim = params.get("trim");
    const paper = params.get("paper");
    const next = fit({
      ...EMPTY,
      binding,
      trimId: trim && findKdpTrim(trim) ? trim : EMPTY.trimId,
      paper: isPaperId(paper) ? paper : EMPTY.paper,
      pages,
    });
    setDraft(next);
    const outcome = compute(next);
    if ("shown" in outcome) setShown(outcome.shown);
    else setError(outcome.error);
  }, []);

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
    setError(null);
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
        <ChoiceGroup
          choices={[
            { value: "paperback", label: "Paperback" },
            { value: "hardcover", label: "Hardcover" },
          ]}
          className="[&>div]:w-full"
          hideLabel
          label="Binding"
          look="segmented"
          onChange={(value) => {
            if (value === "paperback" || value === "hardcover") update({ binding: value });
          }}
          value={draft.binding}
        />
        <Select
          className="w-full"
          label="Trim size"
          onChange={(value) => {
            if (value) update({ trimId: value });
          }}
          options={trims}
          value={draft.trimId}
        />
        <Select
          className="w-full"
          label="Paper and ink"
          onChange={(value) => {
            if (isPaperId(value)) update({ paper: value });
          }}
          options={papers}
          value={draft.paper}
        />
        <NumberField
          error={error?.field === "pages" ? error.message : undefined}
          inputMode="numeric"
          label="Page count"
          onChange={(event) => update({ pages: event.target.value })}
          placeholder="280"
          unit="pages"
          value={draft.pages}
        />
        <Switch
          checked={draft.bleed}
          description="Art or color runs to the page edge"
          label="Interior bleed"
          onChange={(event) => update({ bleed: event.target.checked })}
        />
        <ChoiceGroup
          choices={[
            { value: "ltr", label: "Left to right" },
            { value: "rtl", label: "Right to left" },
          ]}
          className="[&>div]:w-full"
          label="Reading direction"
          look="segmented"
          onChange={(value) => {
            if (value === "ltr" || value === "rtl") update({ direction: value });
          }}
          value={draft.direction}
        />

        {error?.field === "setup" ? <p className="text-xs text-danger">{error.message}</p> : null}

        <div className="flex items-center gap-2 pt-1">
          <Button className="flex-1" type="submit" variant="primary">
            Calculate setup
          </Button>
          {dirty || shown ? (
            <Button onClick={reset} size="md" type="button" variant="ghost">
              Reset
            </Button>
          ) : null}
        </div>
      </form>

      <section aria-label="Book setup result" className="min-w-0">
        {stale ? (
          <StatusMessage className="mb-4" tone="neutral">
            Inputs changed. Click Calculate setup to update.
          </StatusMessage>
        ) : null}

        {!shown ? (
          <div className="py-6 @3xl:py-12">
            <EmptyState
              action={
                <Button onClick={tryPreset} size="sm" variant="secondary">
                  Try a 280-page 6 × 9 paperback
                </Button>
              }
              description="Full-wrap cover size, spine width, gutter and margins, with a to-scale cover proof."
              title="Enter your book's trim and page count"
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
  const { values, issues } = shown;
  const spineText = values.effectivePageCount >= SPINE_TEXT_MIN_PAGES;
  const spineSafe = Math.max(0, values.spine.widthInches - SPINE_SAFE_INSET * 2);
  const paper = PAPERS.find(
    (item) => item.interior === values.interior && item.paper === values.paper,
  );
  const hardcover = values.binding === "hardcover";
  const margins = values.margins;
  const warnings = issues.filter((item) => item.severity === "warning");

  const summary = [
    `${hardcover ? "Hardcover" : "Paperback"} · ${values.trimLabel} · ${values.pageCount} pages · ${paper?.label ?? ""}`,
    `Full cover: ${inch(values.cover.widthInches)} × ${inch(values.cover.heightInches)} (${px(values.cover.widthPixels)} × ${px(values.cover.heightPixels)} px at 300 DPI)`,
    `Spine: ${inch(values.spine.widthInches, 4)} (${values.spine.widthMillimeters} mm)`,
    `Interior page: ${inch(values.page.widthInches)} × ${inch(values.page.heightInches)}${values.bleed ? " with bleed" : ""}`,
    `Margins: inside ${inch(margins.insideInches)}, outside/top/bottom ${inch(margins.outsideInches)}`,
  ].join("\n");

  return (
    <div className={cx("flex flex-col gap-6 transition-opacity", stale && "opacity-60")}>
      <Stats
        items={[
          {
            label: "Full cover",
            value: `${values.cover.widthInches.toFixed(3)} × ${values.cover.heightInches.toFixed(3)} in`,
            note: `${px(values.cover.widthPixels)} × ${px(values.cover.heightPixels)} px`,
          },
          {
            label: hardcover ? "Spine (estimate)" : "Spine width",
            value: inch(values.spine.widthInches),
            note: spineText
              ? "Spine text allowed"
              : `No spine text under ${SPINE_TEXT_MIN_PAGES} pp`,
          },
          {
            label: "Inside gutter",
            value: inch(margins.insideInches),
            note: `For ${values.effectivePageCount} pages`,
          },
          {
            label: "Outside, top, bottom",
            value: inch(margins.outsideInches),
            note: values.bleed ? "With bleed" : "No bleed",
          },
        ]}
      />

      <BlueprintFrame
        actions={<ActionButton kind="copy" label="Copy specs" text={summary} variant="ghost" />}
        note={
          hardcover
            ? "Case wrap and hinge sizes are estimates. Check the final template in KDP's cover calculator."
            : "Red dashed edge is the 0.125 in bleed. Keep text inside the dotted safe lines."
        }
        title={`Full-wrap cover · ${values.trimLabel} · ${values.pageCount} pp · ${paper?.label ?? ""}`}
      >
        <CoverBlueprint values={values} />
      </BlueprintFrame>

      {warnings.length || !spineText ? (
        <div className="flex flex-col gap-2">
          {!spineText ? (
            <StatusMessage tone="warning">
              Spine text needs {SPINE_TEXT_MIN_PAGES}+ pages. At {values.effectivePageCount} pages,
              keep the spine blank.
            </StatusMessage>
          ) : null}
          {warnings.map((item) => (
            <StatusMessage key={item.code} tone="warning">
              {item.message}
            </StatusMessage>
          ))}
        </div>
      ) : null}

      <DetailList
        items={[
          {
            label: "Cover canvas",
            value: `${inch(values.cover.widthInches)} × ${inch(values.cover.heightInches)} · ${mm(values.cover.widthInches)} × ${mm(values.cover.heightInches)} · ${px(values.cover.widthPixels)} × ${px(values.cover.heightPixels)} px`,
          },
          {
            label: "Spine",
            value: `${inch(values.spine.widthInches, 4)} · ${values.spine.widthMillimeters} mm${spineText ? ` · text area ${inch(spineSafe)}` : ""}`,
          },
          {
            label: "Interior page",
            value: `${inch(values.page.widthInches)} × ${inch(values.page.heightInches)} · ${mm(values.page.widthInches)} × ${mm(values.page.heightInches)}${values.bleed ? " (with bleed)" : ""}`,
          },
          {
            label: "Trim",
            value: `${inch(values.trim.widthInches)} × ${inch(values.trim.heightInches)} · ${mm(values.trim.widthInches)} × ${mm(values.trim.heightInches)}`,
          },
          {
            label: "Margins",
            value: `Inside ${inch(margins.insideInches)} (${mm(margins.insideInches)}) · outside, top, bottom ${inch(margins.outsideInches)} (${mm(margins.outsideInches)})`,
          },
          {
            label: "Barcode area",
            value: hardcover
              ? "2 × 1.2 in, lower back cover"
              : `2 × 1.2 in, ${BARCODE.inset} in from the spine and bottom trim`,
          },
          {
            label: "Page range",
            value: `${values.pageLimit.min} to ${values.pageLimit.max} pages for this setup`,
          },
        ]}
        mono
      />

      <div className="flex flex-wrap items-center justify-end gap-4 text-[0.8125rem]">
        <Link
          className="text-muted underline decoration-line-strong underline-offset-4 hover:text-fg"
          href="/kdp-pdf-preflight-checker"
        >
          Preflight your PDF →
        </Link>
        <Link
          className="text-muted underline decoration-line-strong underline-offset-4 hover:text-fg"
          href="/kdp-royalty-calculator"
        >
          Check royalties →
        </Link>
      </div>
    </div>
  );
}

/** A to-scale full-wrap cover: bleed, back, spine, front, safe lines and the barcode box. */
function CoverBlueprint({ values }: { values: KdpSetupValues }) {
  const hardcover = values.binding === "hardcover";
  const coverW = values.cover.widthInches;
  const coverH = values.cover.heightInches;
  const view = 640;
  const pad = 14;
  const top = 26;
  const scale = (view - pad * 2) / coverW;
  const height = top + coverH * scale + 30;
  const edgeX = values.segments[0].widthInches;
  const edgeY = (coverH - values.trim.heightInches) / 2;
  const sx = (inches: number) => pad + inches * scale;
  const sy = (inches: number) => top + inches * scale;

  let cursor = 0;
  const bands = values.segments.map((segment, index) => {
    const start = cursor;
    cursor += segment.widthInches;
    return { ...segment, start, index };
  });
  const spine = bands.find((band) => band.label.startsWith("Spine"));
  const back = bands.find((band) => band.label === "Back");
  const front = bands.find((band) => band.label === "Front");
  const hinges = bands.filter((band) => band.label === "Hinge");

  // The barcode sits on the back cover, near the spine and the bottom trim.
  const backNearSpine = back && spine ? back.start < spine.start : true;
  const barcodeX = back
    ? backNearSpine
      ? back.start + back.widthInches - BARCODE.inset - BARCODE.width
      : back.start + BARCODE.inset
    : 0;
  const barcodeY = edgeY + values.trim.heightInches - BARCODE.inset - BARCODE.height;
  const trimLabel = `${values.trim.widthInches.toFixed(3)} × ${values.trim.heightInches.toFixed(3)} in`;

  return (
    <svg
      aria-labelledby="cover-blueprint-title"
      className="block h-auto w-full"
      role="img"
      viewBox={`0 0 ${view} ${height.toFixed(1)}`}
    >
      <title id="cover-blueprint-title">
        {`Full-wrap ${hardcover ? "hardcover" : "paperback"} cover, ${coverW.toFixed(3)} by ${coverH.toFixed(3)} inches: back cover ${trimLabel}, spine ${values.spine.widthInches.toFixed(3)} inches, front cover ${trimLabel}.`}
      </title>
      <text className="fill-muted font-mono text-[11px]" textAnchor="middle" x={view / 2} y={16}>
        {`Full width ${coverW.toFixed(3)} in · ${(coverW * 25.4).toFixed(1)} mm · ${px(values.cover.widthPixels)} px`}
      </text>
      <rect
        className="fill-bg stroke-danger"
        height={coverH * scale}
        rx={2}
        strokeDasharray="5 3"
        strokeWidth={1.2}
        width={coverW * scale}
        x={sx(0)}
        y={sy(0)}
      />
      <rect
        className="fill-none stroke-muted"
        height={values.trim.heightInches * scale}
        strokeWidth={1.1}
        width={(coverW - edgeX * 2) * scale}
        x={sx(edgeX)}
        y={sy(edgeY)}
      />
      {spine ? (
        <rect
          className="fill-accent-text/15 stroke-accent-text"
          height={values.trim.heightInches * scale}
          strokeWidth={1.1}
          width={Math.max(spine.widthInches * scale, 1)}
          x={sx(spine.start)}
          y={sy(edgeY)}
        />
      ) : null}
      {hinges.map((hinge) => (
        <rect
          className="fill-faint/10 stroke-line-strong"
          height={values.trim.heightInches * scale}
          key={hinge.index}
          strokeDasharray="2 3"
          width={hinge.widthInches * scale}
          x={sx(hinge.start)}
          y={sy(edgeY)}
        />
      ))}
      {[back, front].map((panel) =>
        panel ? (
          <g key={panel.label}>
            <rect
              className="fill-none stroke-line-strong"
              height={(values.trim.heightInches - COVER_SAFE_INSET * 2) * scale}
              strokeDasharray="2 3"
              width={(panel.widthInches - COVER_SAFE_INSET * 2) * scale}
              x={sx(panel.start + COVER_SAFE_INSET)}
              y={sy(edgeY + COVER_SAFE_INSET)}
            />
            <text
              className="fill-fg font-display text-[14px] font-semibold"
              textAnchor="middle"
              x={sx(panel.start + panel.widthInches / 2)}
              y={sy(coverH / 2) - 6}
            >
              {panel.label === "Back" ? "Back cover" : "Front cover"}
            </text>
            <text
              className="fill-muted font-mono text-[11px]"
              textAnchor="middle"
              x={sx(panel.start + panel.widthInches / 2)}
              y={sy(coverH / 2) + 12}
            >
              {trimLabel}
            </text>
          </g>
        ) : null,
      )}
      {back ? (
        <g>
          <rect
            className="fill-warning/15 stroke-warning"
            height={BARCODE.height * scale}
            rx={2}
            strokeWidth={1}
            width={BARCODE.width * scale}
            x={sx(barcodeX)}
            y={sy(barcodeY)}
          />
          <text
            className="fill-warning font-mono text-[10px]"
            textAnchor="middle"
            x={sx(barcodeX + BARCODE.width / 2)}
            y={sy(barcodeY + BARCODE.height / 2) + 3}
          >
            Barcode 2 × 1.2
          </text>
        </g>
      ) : null}
      {spine ? (
        <text
          className="fill-accent-text font-mono text-[10px]"
          textAnchor="middle"
          transform={`rotate(-90 ${sx(spine.start + spine.widthInches / 2) + 3.5} ${sy(coverH / 2)})`}
          x={sx(spine.start + spine.widthInches / 2) + 3.5}
          y={sy(coverH / 2)}
        >
          {`Spine ${values.spine.widthInches.toFixed(3)} in`}
        </text>
      ) : null}
      <text
        className="fill-faint font-mono text-[10.5px]"
        textAnchor="middle"
        x={view / 2}
        y={height - 9}
      >
        {`Height ${coverH.toFixed(3)} in · ${(coverH * 25.4).toFixed(1)} mm · ${px(values.cover.heightPixels)} px · ${hardcover ? "0.51 in wrap" : "0.125 in bleed"}`}
      </text>
    </svg>
  );
}
