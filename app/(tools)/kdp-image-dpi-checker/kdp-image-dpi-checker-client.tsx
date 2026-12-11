"use client";

import Link from "next/link";
import { type FormEvent, useRef, useState } from "react";
import { ActionButton } from "@/components/ui/action-button";
import { Button } from "@/components/ui/button";
import { ChoiceGroup, Switch } from "@/components/ui/choices";
import { DataTable } from "@/components/ui/data-table";
import { EmptyState } from "@/components/ui/empty-state";
import { FileUpload, type UploadFile } from "@/components/ui/file-upload";
import { FilterBar } from "@/components/ui/filter-bar";
import { NumberField } from "@/components/ui/number-field";
import { type BadgeTone, Stats, StatusDot } from "@/components/ui/results";
import { Select } from "@/components/ui/select";
import { StatusMessage } from "@/components/ui/status-message";
import { cx } from "@/components/ui/styles";
import {
  calculatePlacement,
  KdpImageError,
  type KdpImageHeader,
  parseKdpImageBytes,
} from "@/lib/kdp/image-dpi";
import { findKdpTrim, KDP_PAPERBACK_COVER_BLEED_INCHES, KDP_TRIMS } from "@/lib/kdp/specs";

const MAX_FILES = 50;
const KDP_LOW_DPI = 200;
/** Only mention cropping when the shapes differ by more than 3%. */
const CROP_NOTICE = 0.03;

const PLACEMENTS = [
  ...KDP_TRIMS.map((trim) => ({ value: trim.id, label: `${trim.label} · full page` })),
  { value: "custom", label: "Custom size" },
];

type Status = "pass" | "warn" | "fail";
type Filter = "all" | Status;

type Picked = { id: string; file: File };

type Draft = {
  placement: string;
  customWidth: string;
  customHeight: string;
  minDpi: string;
  bleed: boolean;
};

type Errors = Partial<Record<"files" | "customWidth" | "customHeight" | "minDpi", string>>;

type Row = {
  id: string;
  name: string;
  size: number;
  header: KdpImageHeader | null;
  error: string | null;
  storedDpi: number | null;
  dpi: number | null;
  maxWidth: number | null;
  maxHeight: number | null;
  distorted: boolean;
  status: Status;
};

type Shown = {
  rows: Row[];
  widthInches: number;
  heightInches: number;
  minDpi: number;
  placementLabel: string;
};

const EMPTY: Draft = {
  placement: "8.5x8.5",
  customWidth: "",
  customHeight: "",
  minDpi: "300",
  bleed: true,
};

const STATUS: Record<Status, { tone: BadgeTone; label: string }> = {
  pass: { tone: "success", label: "Print ready" },
  warn: { tone: "warning", label: "Soft" },
  fail: { tone: "danger", label: "Too small" },
};

// A real, minimal PNG built in the browser: signature, IHDR, optional pHYs, zlib IDAT, IEND.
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

async function deflate(raw: Uint8Array) {
  const stream = new Blob([raw as BlobPart]).stream().pipeThrough(new CompressionStream("deflate"));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

async function samplePng(width: number, height: number, storedDpi?: number) {
  const rowBytes = 1 + Math.ceil(width / 8);
  const raw = new Uint8Array(rowBytes * height).fill(0xff);
  for (let y = 0; y < height; y += 1) raw[y * rowBytes] = 0;
  const header = new Uint8Array(13);
  const view = new DataView(header.buffer);
  view.setUint32(0, width);
  view.setUint32(4, height);
  header[8] = 1; // 1-bit grayscale
  const parts = [new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]), chunk("IHDR", header)];
  if (storedDpi) {
    const phys = new Uint8Array(9);
    const ppm = Math.round(storedDpi / 0.0254);
    new DataView(phys.buffer).setUint32(0, ppm);
    new DataView(phys.buffer).setUint32(4, ppm);
    phys[8] = 1;
    parts.push(chunk("pHYs", phys));
  }
  parts.push(chunk("IDAT", await deflate(raw)), chunk("IEND", new Uint8Array()));
  return new Blob(parts as BlobPart[], { type: "image/png" });
}

async function samples(): Promise<Picked[]> {
  const specs: [string, number, number, number | undefined][] = [
    ["cover-art.png", 2625, 2625, 72],
    ["chapter-map.png", 1800, 1800, 300],
    ["author-photo.png", 1050, 1050, 300],
  ];
  return Promise.all(
    specs.map(async ([name, width, height, dpi], index) => {
      const png = await samplePng(width, height, dpi);
      return {
        id: `sample-${index}`,
        file: new File([png], name, { type: "image/png" }),
      };
    }),
  );
}

function placementSize(draft: Draft): { width: number; height: number; label: string } | Errors {
  const bleedW = draft.bleed ? KDP_PAPERBACK_COVER_BLEED_INCHES : 0;
  const bleedH = draft.bleed ? KDP_PAPERBACK_COVER_BLEED_INCHES * 2 : 0;
  if (draft.placement !== "custom") {
    const trim = findKdpTrim(draft.placement);
    if (!trim) return { customWidth: "Choose a size." };
    return {
      width: trim.widthInches + bleedW,
      height: trim.heightInches + bleedH,
      label: `${trim.label}${draft.bleed ? " + bleed" : ""}`,
    };
  }
  const errors: Errors = {};
  const read = (raw: string) => {
    const value = Number(raw.trim());
    return raw.trim() && Number.isFinite(value) && value >= 0.1 && value <= 100 ? value : null;
  };
  const width = read(draft.customWidth);
  const height = read(draft.customHeight);
  if (width === null) errors.customWidth = "0.1 to 100 in.";
  if (height === null) errors.customHeight = "0.1 to 100 in.";
  if (width === null || height === null) return errors;
  return {
    width: width + bleedW,
    height: height + bleedH,
    label: `${width} × ${height} in${draft.bleed ? " + bleed" : ""}`,
  };
}

function storedDensity(header: KdpImageHeader) {
  const known = header.densities.find((d) => d.horizontalDpi !== null && d.verticalDpi !== null);
  return known ? Math.min(known.horizontalDpi ?? 0, known.verticalDpi ?? 0) : null;
}

async function inspect(
  picked: Picked[],
  draft: Draft,
): Promise<{ shown: Shown } | { errors: Errors }> {
  const errors: Errors = {};
  if (!picked.length) errors.files = "Add at least one PNG or JPEG.";
  const minDpi = Number(draft.minDpi.trim());
  if (!/^\d+$/.test(draft.minDpi.trim()) || minDpi < 72 || minDpi > 1200)
    errors.minDpi = "72 to 1,200.";
  const size = placementSize(draft);
  if ("customWidth" in size || "customHeight" in size) Object.assign(errors, size);
  if (Object.keys(errors).length || !("width" in size)) return { errors };
  const warnFloor = Math.min(KDP_LOW_DPI, minDpi);

  const rows = await Promise.all(
    picked.map(async ({ id, file }): Promise<Row> => {
      const base = { id, name: file.name, size: file.size };
      try {
        const header = parseKdpImageBytes(new Uint8Array(await file.arrayBuffer()));
        const placement = calculatePlacement(header, size.width, size.height);
        const dpi = placement.controllingDpi;
        return {
          ...base,
          header,
          error: null,
          storedDpi: storedDensity(header),
          dpi,
          maxWidth: header.width / minDpi,
          maxHeight: header.height / minDpi,
          distorted:
            Math.abs(header.width / header.height / (size.width / size.height) - 1) > CROP_NOTICE,
          status: dpi >= minDpi ? "pass" : dpi >= warnFloor ? "warn" : "fail",
        };
      } catch (error) {
        return {
          ...base,
          header: null,
          error: error instanceof KdpImageError ? error.message : "This file could not be read.",
          storedDpi: null,
          dpi: null,
          maxWidth: null,
          maxHeight: null,
          distorted: false,
          status: "fail",
        };
      }
    }),
  );
  return {
    shown: {
      rows,
      widthInches: size.width,
      heightInches: size.height,
      minDpi,
      placementLabel: size.label,
    },
  };
}

const num = (value: number) => value.toLocaleString("en-US");

export function KdpImageDpiClient() {
  const [draft, setDraft] = useState<Draft>(EMPTY);
  const [picked, setPicked] = useState<Picked[]>([]);
  const [errors, setErrors] = useState<Errors>({});
  const [shown, setShown] = useState<Shown | null>(null);
  const [stale, setStale] = useState(false);
  const [working, setWorking] = useState(false);
  const [failed, setFailed] = useState<string | null>(null);
  const [filter, setFilter] = useState<Filter>("all");
  const nextId = useRef(1);
  const runId = useRef(0);

  const dirty = picked.length > 0 || JSON.stringify(draft) !== JSON.stringify(EMPTY);

  function markChanged() {
    if (working) {
      runId.current += 1;
      setWorking(false);
    }
    if (shown) setStale(true);
  }

  function update(patch: Partial<Draft>) {
    setDraft((current) => ({ ...current, ...patch }));
    markChanged();
  }

  async function run(nextDraft: Draft, nextPicked: Picked[]) {
    const id = ++runId.current;
    setFailed(null);
    setWorking(true);
    try {
      const outcome = await inspect(nextPicked, nextDraft);
      if (runId.current !== id) return;
      if ("errors" in outcome) {
        setErrors(outcome.errors);
        return;
      }
      setErrors({});
      setShown(outcome.shown);
      setFilter("all");
      setStale(false);
    } catch {
      if (runId.current !== id) return;
      setFailed("The image check could not finish. Try again with PNG or JPEG files.");
    } finally {
      if (runId.current === id) setWorking(false);
    }
  }

  function addFiles(files: File[]) {
    const room = Math.max(0, MAX_FILES - picked.length);
    const added = files.slice(0, room).map((file) => {
      const id = `file-${nextId.current}`;
      nextId.current += 1;
      return { id, file };
    });
    if (files.length > room) {
      setErrors((current) => ({
        ...current,
        files: `Up to ${MAX_FILES} images at once. Only the first ${MAX_FILES} were kept.`,
      }));
    } else if (errors.files) {
      setErrors((current) => ({ ...current, files: undefined }));
    }
    setPicked((current) => [...current, ...added]);
    markChanged();
  }

  function removeFile(id: string) {
    setPicked((current) => current.filter((item) => item.id !== id));
    markChanged();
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
      const sample = await samples();
      if (runId.current !== id) return;
      const nextDraft = { ...EMPTY };
      setDraft(nextDraft);
      setPicked(sample);
      await run(nextDraft, sample);
    } catch {
      if (runId.current !== id) return;
      setWorking(false);
      setFailed("The sample images could not be built in this browser.");
    }
  }

  function reset() {
    runId.current += 1;
    setWorking(false);
    setDraft(EMPTY);
    setPicked([]);
    setErrors({});
    setShown(null);
    setStale(false);
    setFailed(null);
    setFilter("all");
  }

  const rowsById = new Map(shown?.rows.map((row) => [row.id, row]));
  const uploadFiles: UploadFile[] = picked.map(({ id, file }) => {
    const row = stale ? undefined : rowsById.get(id);
    return {
      id,
      name: file.name,
      size: file.size,
      status: working ? "working" : row ? (row.error ? "error" : "done") : "ready",
      message: row?.error ?? undefined,
    };
  });

  return (
    <div className="flex flex-col gap-8 border-t border-line pt-7">
      <form className="flex min-w-0 flex-col gap-5" noValidate onSubmit={submit}>
        <div className="grid gap-4 @2xl:grid-cols-[minmax(0,1.4fr)_minmax(0,0.8fr)_auto] @2xl:items-end">
          <Select
            className="w-full"
            label="Placement size"
            onChange={(value) => {
              if (value) update({ placement: value });
            }}
            options={PLACEMENTS}
            value={draft.placement}
          />
          <NumberField
            error={errors.minDpi}
            inputMode="numeric"
            label="Pass at"
            onChange={(event) => update({ minDpi: event.target.value })}
            placeholder="300"
            unit="DPI"
            value={draft.minDpi}
          />
          <Switch
            checked={draft.bleed}
            className="@2xl:pb-2"
            label="Add 0.125 in bleed"
            onChange={(event) => update({ bleed: event.target.checked })}
          />
        </div>
        {draft.placement === "custom" ? (
          <div className="grid max-w-md grid-cols-2 gap-2.5">
            <NumberField
              error={errors.customWidth}
              label="Width"
              onChange={(event) => update({ customWidth: event.target.value })}
              placeholder="4"
              unit="in"
              value={draft.customWidth}
            />
            <NumberField
              error={errors.customHeight}
              label="Height"
              onChange={(event) => update({ customHeight: event.target.value })}
              placeholder="3"
              unit="in"
              value={draft.customHeight}
            />
          </div>
        ) : null}

        <FileUpload
          accept="image/png,image/jpeg,.png,.jpg,.jpeg"
          files={uploadFiles}
          hint={`PNG or JPEG, up to ${MAX_FILES} files, 25 MB each. Checked in your browser, never uploaded.`}
          label="Images"
          maxSizeMB={25}
          multiple
          onFiles={addFiles}
          onRemove={removeFile}
        />
        {errors.files ? <p className="text-xs text-danger">{errors.files}</p> : null}

        <div className="flex flex-wrap items-center gap-2">
          <Button disabled={working} type="submit" variant="primary">
            {working ? "Checking…" : "Check images"}
          </Button>
          {dirty || shown ? (
            <Button onClick={reset} size="md" type="button" variant="ghost">
              Reset
            </Button>
          ) : null}
        </div>
      </form>

      <section aria-label="Image DPI result" className="min-w-0 border-t border-line pt-7">
        {failed ? (
          <StatusMessage className="mb-4" tone="danger">
            {failed}
          </StatusMessage>
        ) : null}
        {stale ? (
          <StatusMessage className="mb-4" tone="neutral">
            Inputs changed. Click Check images to update.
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
                  Try 3 sample images
                </Button>
              }
              description="Real print DPI for each image at your page size, what the file's stored DPI says, and the largest sharp print size."
              title="Add the images for your book"
              kind={working ? "loading" : "empty"}
            />
          </div>
        ) : (
          <Result filter={filter} onFilter={setFilter} shown={shown} stale={stale} />
        )}
      </section>
    </div>
  );
}

function Result({
  shown,
  stale,
  filter,
  onFilter,
}: {
  shown: Shown;
  stale: boolean;
  filter: Filter;
  onFilter: (filter: Filter) => void;
}) {
  const { rows, minDpi } = shown;
  const counts = { pass: 0, warn: 0, fail: 0 };
  for (const row of rows) counts[row.status] += 1;
  const visible = filter === "all" ? rows : rows.filter((row) => row.status === filter);
  const needW = Math.ceil(shown.widthInches * minDpi);
  const needH = Math.ceil(shown.heightInches * minDpi);
  const lowest = rows.reduce<number | null>(
    (low, row) => (row.dpi === null ? low : low === null ? row.dpi : Math.min(low, row.dpi)),
    null,
  );
  const fakeStamp = rows.some(
    (row) => row.storedDpi !== null && row.dpi !== null && Math.abs(row.storedDpi - row.dpi) > 25,
  );

  const report = [
    `Placement: ${shown.placementLabel} (${shown.widthInches.toFixed(3)} × ${shown.heightInches.toFixed(3)} in) · pass at ${minDpi} DPI`,
    `Needs ${num(needW)} × ${num(needH)} px`,
    ...rows.map((row) =>
      row.header && row.dpi !== null
        ? `${row.name}: ${row.header.width} × ${row.header.height} px, ${Math.floor(row.dpi)} DPI, ${STATUS[row.status].label}`
        : `${row.name}: ${row.error}`,
    ),
  ].join("\n");

  return (
    <div className={cx("flex flex-col gap-6 transition-opacity", stale && "opacity-60")}>
      <Stats
        items={[
          {
            label: "Images",
            value: num(rows.length),
            note: lowest === null ? "None readable" : `Lowest ${Math.floor(lowest)} DPI`,
          },
          { label: `Passed`, value: num(counts.pass), note: `${minDpi}+ DPI` },
          {
            label: "Soft",
            value: num(counts.warn),
            note: `${Math.min(KDP_LOW_DPI, minDpi)}–${minDpi - 1} DPI`,
          },
          {
            label: "Too small",
            value: num(counts.fail),
            note: `Under ${Math.min(KDP_LOW_DPI, minDpi)} DPI or unreadable`,
          },
        ]}
      />

      {fakeStamp ? (
        <StatusMessage tone="neutral">
          Some files store a DPI that doesn't match their real print DPI. Print uses pixels and page
          size, so we go by the real number.
        </StatusMessage>
      ) : null}

      <FilterBar
        activeFilters={filter === "all" ? 0 : 1}
        count={`${visible.length} of ${rows.length} images · needs ${num(needW)} × ${num(needH)} px`}
        filters={
          <ChoiceGroup
            choices={[
              { value: "all", label: `All (${rows.length})` },
              { value: "pass", label: `Print ready (${counts.pass})` },
              { value: "warn", label: `Soft (${counts.warn})` },
              { value: "fail", label: `Too small (${counts.fail})` },
            ]}
            label="Status"
            look="chips"
            onChange={(value) => {
              if (value === "all" || value === "pass" || value === "warn" || value === "fail")
                onFilter(value);
            }}
            value={filter}
          />
        }
        onClearFilters={() => onFilter("all")}
      />

      <DataTable
        columns={[
          {
            key: "file",
            label: "File",
            render: (row: Row) => <span className="font-mono text-[0.8125rem]">{row.name}</span>,
            value: (row: Row) => row.name,
          },
          {
            key: "pixels",
            label: "Pixels",
            value: (row: Row) =>
              row.header ? `${num(row.header.width)} × ${num(row.header.height)}` : "—",
            hideBelow: "sm",
          },
          {
            key: "stored",
            label: "Stored DPI",
            value: (row: Row) =>
              row.storedDpi === null ? "None" : String(Math.round(row.storedDpi)),
            hideBelow: "md",
          },
          {
            key: "dpi",
            label: "Real DPI",
            type: "number",
            value: (row: Row) => row.dpi ?? -1,
            format: (value) => (value < 0 ? "—" : String(Math.floor(value))),
          },
          {
            key: "max",
            label: `Max at ${minDpi}`,
            value: (row: Row) =>
              row.maxWidth !== null && row.maxHeight !== null
                ? `${row.maxWidth.toFixed(2)} × ${row.maxHeight.toFixed(2)} in`
                : "—",
            hideBelow: "lg",
          },
          {
            key: "status",
            label: "Status",
            render: (row: Row) => (
              <StatusDot tone={STATUS[row.status].tone}>
                {row.error ? "Unreadable" : STATUS[row.status].label}
                {row.distorted && !row.error ? (
                  <span className="block text-xs text-faint">Crops to fit</span>
                ) : null}
              </StatusDot>
            ),
            value: (row: Row) => (row.status === "pass" ? 2 : row.status === "warn" ? 1 : 0),
          },
        ]}
        label="Image resolution audit"
        rowKey={(row) => row.id}
        rows={visible}
      />

      <div className="flex flex-wrap items-center justify-between gap-3 text-[0.8125rem]">
        <ActionButton kind="copy" label="Copy report" text={report} variant="ghost" />
        <span className="flex flex-wrap gap-4">
          <Link
            className="text-muted underline decoration-line-strong underline-offset-4 hover:text-fg"
            href="/pixels-to-print-size-calculator"
          >
            Convert pixels to inches →
          </Link>
          <Link
            className="text-muted underline decoration-line-strong underline-offset-4 hover:text-fg"
            href="/kdp-pdf-preflight-checker"
          >
            Preflight the PDF →
          </Link>
        </span>
      </div>
    </div>
  );
}
