"use client";

import Link from "next/link";
import { type FormEvent, useState } from "react";
import { ActionButton } from "@/components/ui/action-button";
import { Button } from "@/components/ui/button";
import { ChoiceGroup } from "@/components/ui/choices";
import { DataTable } from "@/components/ui/data-table";
import { EmptyState } from "@/components/ui/empty-state";
import { NumberField } from "@/components/ui/number-field";
import { Badge, type BadgeTone, PrimaryResult, Stats, StatusDot } from "@/components/ui/results";
import { StatusMessage } from "@/components/ui/status-message";
import { cx } from "@/components/ui/styles";
import { findKdpTrim, KDP_PAPERBACK_COVER_BLEED_INCHES } from "@/lib/kdp/specs";
import {
  calculatePrintSize,
  PIXEL_MAX,
  parsePixelDimension,
  parsePrintResolution,
} from "@/lib/pixels-to-print-size-calculator/print-size";

type Direction = "to-print" | "to-pixels";
type Unit = "in" | "cm" | "mm";

const UNITS: { value: Unit; label: string }[] = [
  { value: "in", label: "in" },
  { value: "cm", label: "cm" },
  { value: "mm", label: "mm" },
];
const PER_INCH: Record<Unit, number> = { in: 1, cm: 2.54, mm: 25.4 };
const QUICK_DPI = ["72", "150", "240", "300", "600"];
const COMPARE_DPI = [72, 150, 240, 300, 600];
const FIT_TRIMS = ["5x8", "5.5x8.5", "6x9", "8.5x8.5", "8.5x11"];

type Draft = {
  direction: Direction;
  width: string;
  height: string;
  unit: Unit;
  dpi: string;
};

type Errors = Partial<Record<"width" | "height" | "dpi", string>>;

type Shown = {
  direction: Direction;
  dpi: number;
  widthPx: number;
  heightPx: number;
  widthIn: number;
  heightIn: number;
  unit: Unit;
  /** The exact engine strings for pixels → print. */
  display?: { in: [string, string]; cm: [string, string]; mm: [string, string] };
};

const EMPTY: Draft = { direction: "to-print", width: "", height: "", unit: "in", dpi: "300" };
const PRESET: Draft = {
  direction: "to-print",
  width: "1800",
  height: "2700",
  unit: "in",
  dpi: "300",
};

function gcd(a: number, b: number): number {
  return b === 0 ? a : gcd(b, a % b);
}

function aspect(width: number, height: number) {
  const divisor = gcd(width, height);
  const w = width / divisor;
  const h = height / divisor;
  if (w <= 50 && h <= 50) return `${w}:${h}`;
  return `${(width / height).toFixed(2)}:1`;
}

const trimNumber = (value: number, digits = 2) =>
  value
    .toFixed(digits)
    .replace(/\.0+$/, "")
    .replace(/(\.\d*?)0+$/, "$1");
const num = (value: number) => value.toLocaleString("en-US");

function compute(draft: Draft): { shown: Shown } | { errors: Errors } {
  const errors: Errors = {};
  const resolution = parsePrintResolution(draft.dpi);
  if (resolution.status === "invalid") errors.dpi = "Use a DPI from 1 to 10,000.";

  if (draft.direction === "to-print") {
    const width = parsePixelDimension(draft.width);
    const height = parsePixelDimension(draft.height);
    if (width.status === "invalid")
      errors.width = width.reason === "missing" ? "Enter a width in pixels." : "Whole pixels.";
    if (height.status === "invalid")
      errors.height = height.reason === "missing" ? "Enter a height in pixels." : "Whole pixels.";
    if (
      Object.keys(errors).length ||
      width.status !== "valid" ||
      height.status !== "valid" ||
      resolution.status !== "valid"
    )
      return { errors };
    const size = calculatePrintSize({
      widthPixels: width.value,
      heightPixels: height.value,
      resolution: resolution.value,
    });
    return {
      shown: {
        direction: "to-print",
        dpi: resolution.value.value,
        widthPx: width.value,
        heightPx: height.value,
        widthIn: size.inches.width,
        heightIn: size.inches.height,
        unit: "in",
        display: {
          in: [size.inches.displayWidth, size.inches.displayHeight],
          cm: [size.centimeters.displayWidth, size.centimeters.displayHeight],
          mm: [size.millimeters.displayWidth, size.millimeters.displayHeight],
        },
      },
    };
  }

  const read = (raw: string): { inches: number } | { error: string } => {
    const value = raw.trim();
    if (!value) return { error: "Enter a size." };
    if (!/^(?:\d+(?:\.\d+)?|\.\d+)$/.test(value)) return { error: "Use a number, like 6." };
    const inches = Number(value) / PER_INCH[draft.unit];
    if (!Number.isFinite(inches) || inches <= 0 || inches > 1000)
      return { error: "Too small or too large." };
    return { inches };
  };
  const width = read(draft.width);
  const height = read(draft.height);
  if ("error" in width) errors.width = width.error;
  if ("error" in height) errors.height = height.error;
  if (
    Object.keys(errors).length ||
    !("inches" in width) ||
    !("inches" in height) ||
    resolution.status !== "valid"
  )
    return { errors };
  const dpi = resolution.value.value;
  const widthPx = Math.round(width.inches * dpi);
  const heightPx = Math.round(height.inches * dpi);
  if (widthPx < 1 || heightPx < 1 || widthPx > PIXEL_MAX || heightPx > PIXEL_MAX)
    return { errors: { width: "That size needs fewer than 1,000,000 px per side." } };
  return {
    shown: {
      direction: "to-pixels",
      dpi,
      widthPx,
      heightPx,
      widthIn: width.inches,
      heightIn: height.inches,
      unit: draft.unit,
    },
  };
}

function quality(dpi: number): { tone: BadgeTone; label: string } {
  if (dpi >= 300) return { tone: "success", label: "Sharp print" };
  if (dpi >= 240) return { tone: "success", label: "Photo print" };
  if (dpi >= 200) return { tone: "warning", label: "Soft up close" };
  if (dpi >= 150) return { tone: "warning", label: "Posters only" };
  return { tone: "danger", label: "Screen only" };
}

export function PixelsToPrintClient() {
  const [draft, setDraft] = useState<Draft>(EMPTY);
  const [errors, setErrors] = useState<Errors>({});
  const [shown, setShown] = useState<Shown | null>(null);
  const [stale, setStale] = useState(false);

  const dirty = JSON.stringify(draft) !== JSON.stringify(EMPTY);
  const toPrint = draft.direction === "to-print";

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

  const unitProps = toPrint
    ? { unit: "px" }
    : {
        units: UNITS,
        unitValue: draft.unit,
        onUnitChange: (value: string) => {
          const unit = UNITS.find((item) => item.value === value);
          if (unit) update({ unit: unit.value });
        },
      };

  return (
    <div className="grid gap-10 border-t border-line pt-7 @3xl:grid-cols-[18.5rem_minmax(0,1fr)] @3xl:gap-10">
      <form
        className="flex min-w-0 flex-col gap-4 @3xl:border-r @3xl:border-line @3xl:pr-8"
        noValidate
        onSubmit={submit}
      >
        <ChoiceGroup
          choices={[
            { value: "to-print", label: "Pixels → Print" },
            { value: "to-pixels", label: "Print → Pixels" },
          ]}
          className="[&>div]:w-full"
          hideLabel
          label="Convert"
          look="segmented"
          onChange={(value) => {
            if (value === "to-print" || value === "to-pixels")
              update({ direction: value, width: "", height: "" });
          }}
          value={draft.direction}
        />
        <div className="grid grid-cols-2 gap-2.5">
          <NumberField
            error={errors.width}
            inputMode={toPrint ? "numeric" : "decimal"}
            label="Width"
            onChange={(event) => update({ width: event.target.value })}
            placeholder={toPrint ? "1800" : "6"}
            value={draft.width}
            {...unitProps}
          />
          <NumberField
            error={errors.height}
            inputMode={toPrint ? "numeric" : "decimal"}
            label="Height"
            onChange={(event) => update({ height: event.target.value })}
            placeholder={toPrint ? "2700" : "9"}
            value={draft.height}
            {...unitProps}
          />
        </div>
        <div className="flex flex-col gap-2">
          <NumberField
            error={errors.dpi}
            label="Resolution"
            onChange={(event) => update({ dpi: event.target.value })}
            placeholder="300"
            unit="DPI"
            value={draft.dpi}
          />
          <div className="flex flex-wrap gap-1.5">
            {QUICK_DPI.map((dpi) => (
              <Button
                aria-pressed={draft.dpi.trim() === dpi}
                className={cx(draft.dpi.trim() === dpi && "border-accent-text text-fg")}
                key={dpi}
                onClick={() => update({ dpi })}
                size="sm"
                type="button"
              >
                {dpi}
              </Button>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-2 pt-1">
          <Button className="flex-1" type="submit" variant="primary">
            Convert
          </Button>
          {dirty || shown ? (
            <Button onClick={reset} size="md" type="button" variant="ghost">
              Reset
            </Button>
          ) : null}
        </div>
      </form>

      <section aria-label="Print size result" className="min-w-0">
        {stale ? (
          <StatusMessage className="mb-4" tone="neutral">
            Inputs changed. Click Convert to update.
          </StatusMessage>
        ) : null}

        {!shown ? (
          <div className="py-6 @3xl:py-12">
            <EmptyState
              action={
                <Button onClick={tryPreset} size="sm" variant="secondary">
                  Try 1800 × 2700 px at 300 DPI
                </Button>
              }
              description="Exact print size in inches, cm and mm, every common DPI, and which KDP trims it fills sharply."
              title="Enter your image size"
            />
          </div>
        ) : (
          <Result shown={shown} stale={stale} />
        )}
      </section>
    </div>
  );
}

type DpiRow = { dpi: number; widthIn: number; heightIn: number; widthPx: number; heightPx: number };
type FitRow = {
  trimId: string;
  label: string;
  needW: number;
  needH: number;
  dpi: number;
};

function Result({ shown, stale }: { shown: Shown; stale: boolean }) {
  const { widthPx, heightPx, widthIn, heightIn, dpi } = shown;
  const megapixels = (widthPx * heightPx) / 1_000_000;
  const toPrint = shown.direction === "to-print";

  const dpiRows: DpiRow[] = COMPARE_DPI.map((value) => ({
    dpi: value,
    widthIn: widthPx / value,
    heightIn: heightPx / value,
    widthPx: Math.round(widthIn * value),
    heightPx: Math.round(heightIn * value),
  }));

  const bleedW = KDP_PAPERBACK_COVER_BLEED_INCHES;
  const bleedH = KDP_PAPERBACK_COVER_BLEED_INCHES * 2;
  const fitRows: FitRow[] = FIT_TRIMS.flatMap((id) => {
    const trim = findKdpTrim(id);
    if (!trim) return [];
    const w = trim.widthInches + bleedW;
    const h = trim.heightInches + bleedH;
    return [
      {
        trimId: id,
        label: trim.label,
        needW: Math.ceil(w * 300),
        needH: Math.ceil(h * 300),
        dpi: Math.min(widthPx / w, heightPx / h),
      },
    ];
  });

  const value = toPrint
    ? `${trimNumber(widthIn)} × ${trimNumber(heightIn)}`
    : `${num(widthPx)} × ${num(heightPx)}`;
  const unitLabel = toPrint ? "in" : "px";
  const lead = toPrint
    ? `${shown.display?.cm[0]} × ${shown.display?.cm[1]} cm · ${shown.display?.mm[0]} × ${shown.display?.mm[1]} mm at ${dpi} DPI.`
    : `${trimNumber(widthIn * PER_INCH[shown.unit], 3)} × ${trimNumber(heightIn * PER_INCH[shown.unit], 3)} ${shown.unit} at ${dpi} DPI needs ${megapixels.toFixed(2)} megapixels.`;

  const summary = [
    toPrint
      ? `${num(widthPx)} × ${num(heightPx)} px at ${dpi} DPI = ${shown.display?.in[0]} × ${shown.display?.in[1]} in (${shown.display?.cm[0]} × ${shown.display?.cm[1]} cm)`
      : `${trimNumber(widthIn, 3)} × ${trimNumber(heightIn, 3)} in at ${dpi} DPI = ${num(widthPx)} × ${num(heightPx)} px`,
    `Megapixels: ${megapixels.toFixed(2)} · Aspect ${aspect(widthPx, heightPx)}`,
    ...fitRows.map(
      (row) =>
        `KDP ${row.label} with bleed: ${Math.floor(row.dpi)} DPI (${row.dpi >= 300 ? "sharp" : `needs ${num(row.needW)} × ${num(row.needH)} px`})`,
    ),
  ].join("\n");

  return (
    <div className={cx("flex flex-col gap-6 transition-opacity", stale && "opacity-60")}>
      <PrimaryResult
        label={toPrint ? `Print size at ${dpi} DPI` : `Pixels needed at ${dpi} DPI`}
        lead={lead}
        tone="accent"
        unit={unitLabel}
        value={value}
      />

      <Stats
        items={[
          { label: "Aspect ratio", value: aspect(widthPx, heightPx), note: "Width : height" },
          {
            label: "Megapixels",
            value: megapixels.toFixed(2),
            note: `${num(widthPx * heightPx)} px`,
          },
          {
            label: "Width",
            value: `${(widthIn * 2.54).toFixed(2)} cm`,
            note: `${(widthIn * 25.4).toFixed(1)} mm`,
          },
          {
            label: "Height",
            value: `${(heightIn * 2.54).toFixed(2)} cm`,
            note: `${(heightIn * 25.4).toFixed(1)} mm`,
          },
        ]}
      />

      <DataTable
        columns={[
          {
            key: "dpi",
            label: "Resolution",
            render: (row: DpiRow) => (
              <span className="inline-flex items-center gap-2">
                {row.dpi} DPI
                {row.dpi === 300 ? <Badge tone="accent">KDP target</Badge> : null}
              </span>
            ),
            value: (row: DpiRow) => row.dpi,
          },
          ...(toPrint
            ? [
                {
                  key: "inches",
                  label: "Inches",
                  value: (row: DpiRow) =>
                    `${trimNumber(row.widthIn)} × ${trimNumber(row.heightIn)}`,
                },
                {
                  key: "mm",
                  label: "Millimeters",
                  value: (row: DpiRow) =>
                    `${Math.round(row.widthIn * 25.4)} × ${Math.round(row.heightIn * 25.4)}`,
                  hideBelow: "sm" as const,
                },
                {
                  key: "quality",
                  label: "Print quality",
                  render: (row: DpiRow) => {
                    const look = quality(row.dpi);
                    return <StatusDot tone={look.tone}>{look.label}</StatusDot>;
                  },
                  value: (row: DpiRow) => quality(row.dpi).label,
                },
              ]
            : [
                {
                  key: "pixels",
                  label: "Pixels",
                  value: (row: DpiRow) => `${num(row.widthPx)} × ${num(row.heightPx)}`,
                },
                {
                  key: "mp",
                  label: "Megapixels",
                  type: "number" as const,
                  value: (row: DpiRow) => (row.widthPx * row.heightPx) / 1_000_000,
                  format: (mp: number) => mp.toFixed(2),
                },
              ]),
        ]}
        label="Size at common resolutions"
        rowKey={(row) => String(row.dpi)}
        rows={dpiRows}
      />

      <div className="flex flex-col gap-2">
        <h2 className="text-sm font-medium text-fg">KDP full-bleed page fit</h2>
        <DataTable
          columns={[
            { key: "trim", label: "KDP trim", value: (row: FitRow) => row.label },
            {
              key: "need",
              label: "Needs at 300 DPI",
              value: (row: FitRow) => `${num(row.needW)} × ${num(row.needH)}`,
              hideBelow: "sm",
            },
            {
              key: "dpi",
              label: "Your DPI",
              type: "number",
              value: (row: FitRow) => row.dpi,
              format: (dpiValue) => String(Math.floor(dpiValue)),
            },
            {
              key: "status",
              label: "Fit",
              render: (row: FitRow) => (
                <StatusDot
                  tone={row.dpi >= 300 ? "success" : row.dpi >= 200 ? "warning" : "danger"}
                >
                  {row.dpi >= 300 ? "Sharp" : row.dpi >= 200 ? "Below 300" : "Too small"}
                </StatusDot>
              ),
              value: (row: FitRow) => (row.dpi >= 300 ? 2 : row.dpi >= 200 ? 1 : 0),
            },
          ]}
          label="KDP trim fit with 0.125 in bleed"
          rowKey={(row) => row.trimId}
          rows={fitRows}
        />
        <p className="text-xs text-faint">
          Each trim includes 0.125 in bleed on the outer edges, the size of a full-bleed page.
        </p>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 text-[0.8125rem]">
        <ActionButton kind="copy" label="Copy summary" text={summary} variant="ghost" />
        <span className="flex flex-wrap gap-4">
          <Link
            className="text-muted underline decoration-line-strong underline-offset-4 hover:text-fg"
            href="/kdp-image-dpi-checker"
          >
            Check image files →
          </Link>
          <Link
            className="text-muted underline decoration-line-strong underline-offset-4 hover:text-fg"
            href="/kdp-book-setup-calculator"
          >
            Get cover size →
          </Link>
        </span>
      </div>
    </div>
  );
}
