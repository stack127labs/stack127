"use client";

import Link from "next/link";
import { type FormEvent, useRef, useState } from "react";
import { ActionButton } from "@/components/ui/action-button";
import { Button } from "@/components/ui/button";
import { ChoiceGroup, Switch } from "@/components/ui/choices";
import { DataTable } from "@/components/ui/data-table";
import { EmptyState } from "@/components/ui/empty-state";
import { FileUpload, type UploadFile } from "@/components/ui/file-upload";
import { NumberField } from "@/components/ui/number-field";
import { DetailList, Stats, StatusDot } from "@/components/ui/results";
import { Select } from "@/components/ui/select";
import { StatusMessage } from "@/components/ui/status-message";
import { cx } from "@/components/ui/styles";
import { Tabs } from "@/components/ui/tabs";
import type {
  KdpPdfExpected,
  KdpPdfFinding,
  KdpPdfPage,
  KdpPdfResult,
} from "@/lib/kdp/pdf-preflight";
import { calculateKdpSetup } from "@/lib/kdp/setup";
import {
  findKdpTrim,
  getKdpInteriorOptions,
  getKdpPageLimit,
  getKdpPaperOptions,
  getKdpTrimOptions,
  KDP_MAX_FILE_MB,
  KDP_PAPERBACK_COVER_BLEED_INCHES,
  type KdpBinding,
  type KdpInterior,
  type KdpPaper,
} from "@/lib/kdp/specs";

type Kind = KdpPdfExpected["kind"];
type PaperId = "white" | "cream" | "groundwood" | "standard-color" | "premium-color";

const PAPERS: { value: PaperId; label: string; interior: KdpInterior; paper: KdpPaper }[] = [
  { value: "white", label: "White · black ink", interior: "black-white", paper: "white" },
  { value: "cream", label: "Cream · black ink", interior: "black-white", paper: "cream" },
  {
    value: "groundwood",
    label: "Groundwood · black ink",
    interior: "black-white",
    paper: "groundwood",
  },
  { value: "standard-color", label: "Standard color", interior: "standard-color", paper: "white" },
  { value: "premium-color", label: "Premium color", interior: "premium-color", paper: "white" },
];

const TOLERANCE = 0.02;

const CHECK_NAMES: Record<string, string> = {
  "dimension-mismatch": "Page size",
  "missing-bleed": "Bleed",
  "cover-spine-mismatch": "Spine width",
  "mixed-page-sizes": "Mixed sizes",
  "page-count-mismatch": "Page count",
  "page-count-out-of-range": "Page range",
  "page-count-too-low": "Page range",
  "page-count-too-high": "Page range",
  "odd-page-count": "Odd pages",
  "fonts-not-embedded": "Fonts",
  "font-embedding-unknown": "Fonts",
  "image-low-resolution": "Image DPI",
  "image-above-600-dpi": "Image DPI",
  "image-resolution-unmeasured": "Image DPI",
  "page-missing-content": "Blank page",
  "page-box-unreadable": "Page boxes",
  "media-box-missing": "Page boxes",
  "eof-missing": "File end",
  "file-too-large": "File size",
  "not-pdf": "File type",
  encrypted: "Encrypted",
  "parse-failed": "Unreadable",
  "no-pages": "No pages",
};

type Draft = {
  kind: Kind;
  binding: KdpBinding;
  trimId: string;
  paper: PaperId;
  bleed: boolean;
  pages: string;
};

type Picked = { id: string; file: File };

type Errors = Partial<Record<"file" | "pages", string>>;

type Shown = {
  result: KdpPdfResult;
  expected: KdpPdfExpected;
  report: string;
  setupLabel: string;
};

const EMPTY: Draft = {
  kind: "interior",
  binding: "paperback",
  trimId: "6x9",
  paper: "cream",
  bleed: false,
  pages: "",
};

function papersFor(binding: KdpBinding) {
  return PAPERS.filter(
    (item) =>
      getKdpInteriorOptions(binding).includes(item.interior) &&
      getKdpPaperOptions(binding, item.interior).includes(item.paper),
  );
}

function fit(draft: Draft): Draft {
  const binding = draft.kind === "paperback-cover" ? "paperback" : draft.binding;
  const trimId = getKdpTrimOptions(binding).some((trim) => trim.id === draft.trimId)
    ? draft.trimId
    : "6x9";
  const paper = papersFor(binding).some((item) => item.value === draft.paper)
    ? draft.paper
    : "white";
  return { ...draft, binding, trimId, paper };
}

function expectedFor(draft: Draft): { expected: KdpPdfExpected; label: string } | Errors {
  const trim = findKdpTrim(draft.trimId);
  const paper = PAPERS.find((item) => item.value === draft.paper) ?? PAPERS[0];
  if (!trim) return { file: "Choose a trim size." };
  if (draft.kind === "interior") {
    const bleedW = draft.bleed ? KDP_PAPERBACK_COVER_BLEED_INCHES : 0;
    const bleedH = draft.bleed ? KDP_PAPERBACK_COVER_BLEED_INCHES * 2 : 0;
    const limit = getKdpPageLimit(trim.id, draft.binding, paper.interior, paper.paper);
    return {
      expected: {
        kind: "interior",
        widthInches: trim.widthInches + bleedW,
        heightInches: trim.heightInches + bleedH,
        trimWidthInches: trim.widthInches,
        trimHeightInches: trim.heightInches,
        bleed: draft.bleed,
        ...(limit ? { pageLimit: limit } : {}),
      },
      label: `${draft.binding === "hardcover" ? "Hardcover" : "Paperback"} interior · ${trim.label} · ${paper.label}${draft.bleed ? " · bleed" : ""}`,
    };
  }
  const pages = draft.pages.trim();
  if (!/^\d+$/.test(pages) || Number(pages) < 1)
    return { pages: "Enter the interior page count, like 280." };
  const setup = calculateKdpSetup({
    binding: "paperback",
    trimId: trim.id,
    pageCount: Number(pages),
    interior: paper.interior,
    paper: paper.paper,
    bleed: false,
    direction: "ltr",
    units: "in",
  });
  if (!setup.values)
    return {
      pages: setup.issues.find((item) => item.severity === "error")?.message ?? "Check the setup.",
    };
  const values = setup.values;
  return {
    expected: {
      kind: "paperback-cover",
      widthInches: values.cover.widthInches,
      heightInches: values.cover.heightInches,
      trimWidthInches: trim.widthInches,
      trimHeightInches: trim.heightInches,
      expectedSpineInches: values.spine.widthInches,
      bleed: true,
      expectedPageCount: 1,
      coverSetup: {
        pageCount: values.pageCount,
        effectivePageCount: values.effectivePageCount,
        issues: setup.issues,
      },
    },
    label: `Paperback cover · ${trim.label} · ${values.pageCount} pages · ${paper.label}`,
  };
}

// --- A real 24-page sample PDF, built in the browser -------------------------------------------

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n += 1) {
    let c = n;
    for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(bytes: Uint8Array) {
  let crc = 0xffffffff;
  for (const byte of bytes) crc = CRC_TABLE[(crc ^ byte) & 0xff] ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}

function chunk(type: string, data: Uint8Array) {
  const out = new Uint8Array(12 + data.length);
  const view = new DataView(out.buffer);
  view.setUint32(0, data.length);
  for (let i = 0; i < 4; i += 1) out[4 + i] = type.charCodeAt(i);
  out.set(data, 8);
  view.setUint32(8 + data.length, crc32(out.subarray(4, 8 + data.length)));
  return out;
}

/** An 8-bit grayscale gradient PNG, for a placed illustration. */
async function gradientPng(size: number) {
  const rowBytes = size + 1;
  const raw = new Uint8Array(rowBytes * size);
  for (let y = 0; y < size; y += 1)
    for (let x = 0; x < size; x += 1) raw[y * rowBytes + 1 + x] = 120 + ((x + y) % 120);
  const stream = new Blob([raw]).stream().pipeThrough(new CompressionStream("deflate"));
  const idat = new Uint8Array(await new Response(stream).arrayBuffer());
  const header = new Uint8Array(13);
  new DataView(header.buffer).setUint32(0, size);
  new DataView(header.buffer).setUint32(4, size);
  header[8] = 8;
  const parts = [
    new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk("IHDR", header),
    chunk("IDAT", idat),
    chunk("IEND", new Uint8Array()),
  ];
  return new Uint8Array(await new Blob(parts as BlobPart[]).arrayBuffer());
}

const SAMPLE_PAGES = 24;
const STRAY_PAGE = 13;
const ART_PAGE = 9;

async function samplePdf(): Promise<File> {
  const { PDFDocument, StandardFonts, rgb } = await import("pdf-lib");
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.TimesRoman);
  const bold = await doc.embedFont(StandardFonts.TimesRomanBold);
  const art = await doc.embedPng(await gradientPng(900));
  const ink = rgb(0.12, 0.12, 0.12);
  for (let number = 1; number <= SAMPLE_PAGES; number += 1) {
    const stray = number === STRAY_PAGE;
    const [width, height] = stray ? [612, 792] : [432, 648];
    const page = doc.addPage([width, height]);
    if (number === 1) {
      page.drawText("The Lighthouse Keeper", { x: 72, y: 420, size: 26, font: bold, color: ink });
      page.drawText("A sample manuscript", { x: 72, y: 388, size: 14, font, color: ink });
      continue;
    }
    page.drawText(stray ? "Map of the Coast (exported at 8.5 x 11)" : `Chapter ${number - 1}`, {
      x: 54,
      y: height - 90,
      size: 16,
      font: bold,
      color: ink,
    });
    if (number === ART_PAGE) {
      page.drawImage(art, { x: 72, y: 200, width: 288, height: 288 });
      continue;
    }
    for (let line = 0; line < 24; line += 1) {
      page.drawText("The tide came in slowly, and the lamp turned through the long night.", {
        x: 54,
        y: height - 130 - line * 18,
        size: 11,
        font,
        color: ink,
      });
    }
    page.drawText(String(number), { x: width / 2 - 4, y: 30, size: 10, font, color: ink });
  }
  const bytes = await doc.save();
  return new File([bytes as BlobPart], "the-lighthouse-keeper-6x9.pdf", {
    type: "application/pdf",
  });
}

// --------------------------------------------------------------------------------------------------

const inch = (value: number | null) => (value === null ? "—" : value.toFixed(3));
const boxSize = (box: KdpPdfPage["trimBox"]) =>
  box ? `${box.widthInches.toFixed(3)} × ${box.heightInches.toFixed(3)}` : "—";
const sizeText = (bytes: number) =>
  bytes < 1024 ** 2
    ? `${Math.max(1, Math.round(bytes / 1024))} KB`
    : `${(bytes / 1024 ** 2).toFixed(1)} MB`;
const plain = (message: string) => message.replace(/^Possible issue: /, "");

function pageMatches(page: KdpPdfPage, expected: KdpPdfExpected) {
  return (
    page.widthInches !== null &&
    page.heightInches !== null &&
    Math.abs(page.widthInches - expected.widthInches) <= TOLERANCE &&
    Math.abs(page.heightInches - expected.heightInches) <= TOLERANCE
  );
}

export function KdpPdfPreflightClient() {
  const [draft, setDraft] = useState<Draft>(EMPTY);
  const [picked, setPicked] = useState<Picked | null>(null);
  const [errors, setErrors] = useState<Errors>({});
  const [shown, setShown] = useState<Shown | null>(null);
  const [stale, setStale] = useState(false);
  const [working, setWorking] = useState(false);
  const [failed, setFailed] = useState<string | null>(null);
  const runId = useRef(0);

  const binding = draft.kind === "paperback-cover" ? "paperback" : draft.binding;
  const trims = getKdpTrimOptions(binding).map((trim) => ({ value: trim.id, label: trim.label }));
  const papers = papersFor(binding).map(({ value, label }) => ({ value, label }));
  const dirty = picked !== null || JSON.stringify(draft) !== JSON.stringify(EMPTY);

  function markChanged() {
    if (working) {
      runId.current += 1;
      setWorking(false);
    }
    if (shown) setStale(true);
  }

  function update(patch: Partial<Draft>) {
    setDraft((current) => fit({ ...current, ...patch }));
    markChanged();
  }

  async function run(nextDraft: Draft, nextPicked: Picked | null) {
    const errs: Errors = {};
    if (!nextPicked) errs.file = "Add a PDF to check.";
    const setup = expectedFor(nextDraft);
    if (!("expected" in setup)) Object.assign(errs, setup);
    if (Object.keys(errs).length || !nextPicked || !("expected" in setup)) {
      setErrors(errs);
      return;
    }
    const id = ++runId.current;
    setErrors({});
    setFailed(null);
    setWorking(true);
    try {
      const { analyzeKdpPdf, formatKdpPdfReport } = await import("@/lib/kdp/pdf-preflight");
      const bytes = new Uint8Array(await nextPicked.file.arrayBuffer());
      const result = await analyzeKdpPdf({
        fileName: nextPicked.file.name,
        bytes,
        expected: setup.expected,
      });
      if (runId.current !== id) return;
      setShown({
        result,
        expected: setup.expected,
        report: `${setup.label}\n${formatKdpPdfReport(result)}`,
        setupLabel: setup.label,
      });
      setStale(false);
    } catch {
      if (runId.current !== id) return;
      setFailed("The PDF reader could not start. Reload the page and try again.");
    } finally {
      if (runId.current === id) setWorking(false);
    }
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    void run(draft, picked);
  }

  async function tryPreset() {
    const id = ++runId.current;
    setFailed(null);
    setWorking(true);
    try {
      const file = await samplePdf();
      if (runId.current !== id) return;
      const next = { ...EMPTY };
      const sample = { id: "sample", file };
      setDraft(next);
      setPicked(sample);
      await run(next, sample);
    } catch {
      if (runId.current !== id) return;
      setWorking(false);
      setFailed("The sample PDF could not be built in this browser.");
    }
  }

  function reset() {
    runId.current += 1;
    setWorking(false);
    setDraft(EMPTY);
    setPicked(null);
    setErrors({});
    setShown(null);
    setStale(false);
    setFailed(null);
  }

  const resultReady = shown && !stale && shown.result.fileName === picked?.file.name;
  const uploadFiles: UploadFile[] = picked
    ? [
        {
          id: picked.id,
          name: picked.file.name,
          size: picked.file.size,
          status: working
            ? "working"
            : resultReady
              ? shown.result.status === "valid"
                ? "done"
                : "error"
              : "ready",
          message: resultReady
            ? `${shown.result.pageCount} pages · ${sizeText(picked.file.size)}`
            : undefined,
        },
      ]
    : [];

  return (
    <div className="flex flex-col gap-8 border-t border-line pt-7">
      <form className="flex min-w-0 flex-col gap-5" noValidate onSubmit={submit}>
        <div className="flex flex-wrap items-end gap-x-6 gap-y-4">
          <ChoiceGroup
            choices={[
              { value: "interior", label: "Interior" },
              { value: "paperback-cover", label: "Paperback cover" },
            ]}
            label="File"
            look="segmented"
            onChange={(value) => {
              if (value === "interior" || value === "paperback-cover") update({ kind: value });
            }}
            value={draft.kind}
          />
          {draft.kind === "interior" ? (
            <ChoiceGroup
              choices={[
                { value: "paperback", label: "Paperback" },
                { value: "hardcover", label: "Hardcover" },
              ]}
              label="Binding"
              look="segmented"
              onChange={(value) => {
                if (value === "paperback" || value === "hardcover") update({ binding: value });
              }}
              value={draft.binding}
            />
          ) : null}
        </div>
        <div className="grid gap-4 @2xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,0.8fr)] @2xl:items-end">
          <Select
            className="w-full"
            label="Expected trim"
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
              const paper = PAPERS.find((item) => item.value === value);
              if (paper) update({ paper: paper.value });
            }}
            options={papers}
            value={draft.paper}
          />
          {draft.kind === "interior" ? (
            <Switch
              checked={draft.bleed}
              className="@2xl:pb-2"
              label="Bleed PDF"
              onChange={(event) => update({ bleed: event.target.checked })}
            />
          ) : (
            <NumberField
              error={errors.pages}
              inputMode="numeric"
              label="Interior pages"
              onChange={(event) => update({ pages: event.target.value })}
              placeholder="280"
              unit="pages"
              value={draft.pages}
            />
          )}
        </div>

        <FileUpload
          accept=".pdf,application/pdf"
          files={uploadFiles}
          hint={`One PDF up to ${KDP_MAX_FILE_MB} MB. Read in your browser, never uploaded.`}
          label="PDF"
          maxSizeMB={KDP_MAX_FILE_MB}
          onFiles={(files) => {
            const file = files[0];
            if (!file) return;
            setPicked({ id: `${file.name}-${file.size}-${file.lastModified}`, file });
            markChanged();
          }}
          onRemove={() => {
            setPicked(null);
            markChanged();
          }}
        />
        {errors.file ? <p className="text-xs text-danger">{errors.file}</p> : null}

        <div className="flex flex-wrap items-center gap-2">
          <Button disabled={working} type="submit" variant="primary">
            {working ? "Checking…" : "Run preflight check"}
          </Button>
          {dirty || shown ? (
            <Button onClick={reset} size="md" type="button" variant="ghost">
              Reset
            </Button>
          ) : null}
        </div>
      </form>

      <section aria-label="PDF preflight result" className="min-w-0 border-t border-line pt-7">
        {failed ? (
          <StatusMessage className="mb-4" tone="danger">
            {failed}
          </StatusMessage>
        ) : null}
        {stale ? (
          <StatusMessage className="mb-4" tone="neutral">
            Inputs changed. Click Run preflight check to update.
          </StatusMessage>
        ) : null}

        {!shown ? (
          <div className="py-6">
            <EmptyState
              action={
                <Button
                  disabled={working}
                  onClick={() => void tryPreset()}
                  size="sm"
                  variant="secondary"
                >
                  Try a 24-page 6 × 9 sample PDF
                </Button>
              }
              description="Page size, bleed, stray pages, page count, fonts and image DPI, checked against KDP's rules."
              kind={working ? "loading" : "empty"}
              title="Add your interior or cover PDF"
            />
          </div>
        ) : (
          <Result shown={shown} stale={stale} />
        )}
      </section>
    </div>
  );
}

type FindingRow = KdpPdfFinding & { id: string };

function Result({ shown, stale }: { shown: Shown; stale: boolean }) {
  const { result, expected } = shown;
  const findings: FindingRow[] = result.findings.map((item, index) => ({
    ...item,
    id: `${index}-${item.code}`,
  }));
  const errorCount = findings.filter((item) => item.severity === "error").length;
  const matching = result.pages.filter((page) => pageMatches(page, expected)).length;
  const { fonts, images } = result;
  const sharpImages = images.measurable - images.lowResolution;
  const expectedSize = `${expected.widthInches.toFixed(3)} × ${expected.heightInches.toFixed(3)} in`;

  const verdict =
    result.status === "invalid" ? (
      <StatusMessage tone="danger">
        {findings[0] ? plain(findings[0].message) : "This PDF could not be checked."}
      </StatusMessage>
    ) : errorCount ? (
      <StatusMessage tone="danger">
        {errorCount} problem{errorCount === 1 ? "" : "s"} to fix before upload.
      </StatusMessage>
    ) : findings.length ? (
      <StatusMessage tone="warning">
        {findings.length} possible issue{findings.length === 1 ? "" : "s"}. Check each one before
        you upload.
      </StatusMessage>
    ) : (
      <StatusMessage tone="success">No issues found against {shown.setupLabel}.</StatusMessage>
    );

  return (
    <div className={cx("flex flex-col gap-6 transition-opacity", stale && "opacity-60")}>
      {verdict}

      <Stats
        items={[
          {
            label: "Pages checked",
            value: result.pageCount.toLocaleString("en-US"),
            note: sizeText(result.fileSizeBytes),
          },
          {
            label: "Trim match",
            value: `${matching} / ${result.pageCount}`,
            note: expectedSize,
          },
          {
            label: "Fonts embedded",
            value: fonts.total ? `${fonts.embedded} / ${fonts.total}` : "No fonts",
            note: fonts.unembedded ? `${fonts.unembedded} not embedded` : "All checked",
          },
          {
            label: "Images 300+ DPI",
            value: images.measurable ? `${sharpImages} / ${images.measurable}` : "No images",
            note:
              images.minimumDpi === null
                ? "Nothing to measure"
                : `Lowest ${Math.floor(images.minimumDpi)} DPI`,
          },
        ]}
      />

      <Tabs
        items={[
          {
            id: "issues",
            label: `Issues (${findings.length})`,
            content: findings.length ? (
              <DataTable
                columns={[
                  {
                    key: "severity",
                    label: "Status",
                    render: (row: FindingRow) => (
                      <StatusDot tone={row.severity === "error" ? "danger" : "warning"}>
                        {row.severity === "error" ? "Fix" : "Check"}
                      </StatusDot>
                    ),
                    value: (row: FindingRow) => (row.severity === "error" ? 1 : 0),
                  },
                  {
                    key: "check",
                    label: "Check",
                    value: (row: FindingRow) => CHECK_NAMES[row.code] ?? row.code,
                  },
                  {
                    key: "page",
                    label: "Page",
                    type: "number",
                    value: (row: FindingRow) => row.pageNumber ?? 0,
                    format: (value) => (value ? String(value) : "All"),
                    hideBelow: "sm",
                  },
                  {
                    key: "detail",
                    label: "Detail",
                    value: (row: FindingRow) => plain(row.message),
                  },
                ]}
                label="Preflight issues"
                rowKey={(row) => row.id}
                rows={findings}
              />
            ) : (
              <StatusMessage tone="success">Nothing to fix in this file.</StatusMessage>
            ),
          },
          {
            id: "pages",
            label: `Page geometry (${result.pages.length})`,
            content: (
              <DataTable
                columns={[
                  {
                    key: "page",
                    label: "Page",
                    type: "number",
                    value: (row: KdpPdfPage) => row.pageNumber,
                  },
                  {
                    key: "size",
                    label: "Page size (in)",
                    value: (row: KdpPdfPage) =>
                      `${inch(row.widthInches)} × ${inch(row.heightInches)}`,
                  },
                  {
                    key: "trim",
                    label: "Trim box",
                    value: (row: KdpPdfPage) =>
                      `${boxSize(row.trimBox)}${row.boxStates.trim === "defaulted" ? " (page)" : ""}`,
                    hideBelow: "md",
                  },
                  {
                    key: "images",
                    label: "Images",
                    type: "number",
                    value: (row: KdpPdfPage) => row.imageCount,
                    hideBelow: "sm",
                  },
                  {
                    key: "status",
                    label: "Status",
                    render: (row: KdpPdfPage) =>
                      pageMatches(row, expected) ? (
                        <StatusDot tone="success">Matches</StatusDot>
                      ) : (
                        <StatusDot tone="danger">Wrong size</StatusDot>
                      ),
                    value: (row: KdpPdfPage) => (pageMatches(row, expected) ? 1 : 0),
                  },
                ]}
                label="Page sizes"
                rowKey={(row) => String(row.pageNumber)}
                rows={[...result.pages]}
              />
            ),
          },
          {
            id: "summary",
            label: "Summary",
            content: (
              <DetailList
                items={[
                  { label: "File", value: result.fileName },
                  { label: "Checked against", value: shown.setupLabel },
                  { label: "Expected page", value: expectedSize },
                  ...(expected.expectedSpineInches !== undefined
                    ? [
                        {
                          label: "Expected spine",
                          value: `${expected.expectedSpineInches.toFixed(4)} in`,
                        },
                      ]
                    : []),
                  ...(expected.pageLimit
                    ? [
                        {
                          label: "Page range",
                          value: `${expected.pageLimit.min} to ${expected.pageLimit.max} pages`,
                        },
                      ]
                    : []),
                  {
                    label: "Fonts",
                    value: `${fonts.embedded} embedded · ${fonts.unembedded} not embedded · ${fonts.unknown} unknown`,
                  },
                  {
                    label: "Images",
                    value: `${images.total} placed · ${images.lowResolution} under 300 DPI · ${images.above600Dpi} over 600 DPI`,
                  },
                  { label: "End marker", value: result.eofPresent ? "Present" : "Missing" },
                  { label: "Encrypted", value: result.encrypted ? "Yes" : "No" },
                ]}
                mono
              />
            ),
          },
        ]}
        label="Preflight views"
      />

      <div className="flex flex-wrap items-center justify-between gap-3 text-[0.8125rem]">
        <ActionButton kind="copy" label="Copy report" text={shown.report} variant="ghost" />
        <span className="flex flex-wrap gap-4">
          <Link
            className="text-muted underline decoration-line-strong underline-offset-4 hover:text-fg"
            href="/kdp-book-setup-calculator"
          >
            Recheck setup sizes →
          </Link>
          <Link
            className="text-muted underline decoration-line-strong underline-offset-4 hover:text-fg"
            href="/kdp-image-dpi-checker"
          >
            Check image DPI →
          </Link>
        </span>
      </div>
    </div>
  );
}
